# Bridge script that executes SQL requests from Node via stdin/stdout JSON-RPC
import json
import sqlite3
import sys

def main():
    db_file = sys.argv[1] if len(sys.argv) > 1 else ':memory:'
    conn = sqlite3.connect(db_file)
    conn.isolation_level = None
    conn.execute('PRAGMA foreign_keys = ON;')
    conn.execute('PRAGMA journal_mode = WAL;')

    in_tx = False

    for line in sys.stdin:
        if not line.strip():
            continue
        try:
            req = json.loads(line)
            action = req.get('action')
            sql = req.get('sql', '')
            params = req.get('params', [])

            if action == 'exec':
                conn.executescript(sql)
                if in_tx:
                    conn.execute('BEGIN;')
                res = {'success': True}
            elif action == 'run':
                cur = conn.cursor()
                cur.execute(sql, params)
                res = {'success': True, 'lastInsertRowId': cur.lastrowid, 'changes': cur.rowcount}
            elif action == 'get_first':
                cur = conn.cursor()
                cur.execute(sql, params)
                row = cur.fetchone()
                if row:
                    cols = [col[0] for col in cur.description]
                    res = {'success': True, 'data': dict(zip(cols, row))}
                else:
                    res = {'success': True, 'data': None}
            elif action == 'get_all':
                cur = conn.cursor()
                cur.execute(sql, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                res = {'success': True, 'data': rows}
            elif action == 'begin':
                conn.execute('BEGIN;')
                in_tx = True
                res = {'success': True}
            elif action == 'commit':
                if in_tx:
                    conn.execute('COMMIT;')
                    in_tx = False
                res = {'success': True}
            elif action == 'rollback':
                if in_tx:
                    try:
                        conn.execute('ROLLBACK;')
                    except Exception:
                        pass
                    in_tx = False
                res = {'success': True}
            else:
                res = {'success': False, 'error': f'Unknown action: {action}'}
        except Exception as e:
            res = {'success': False, 'error': str(e)}

        sys.stdout.write(json.dumps(res) + '\n')
        sys.stdout.flush()

if __name__ == '__main__':
    main()

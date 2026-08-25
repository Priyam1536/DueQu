export function todayLocal() {
  const date = new Date();

  date.setHours(0, 0, 0, 0);

  return date;
}


/*
  Parse the INTERNAL format:

  YYYY-MM-DD

  Example:
  2026-09-15
*/
export function parseISODate(value) {
  if (!value) {
    return null;
  }

  const match =
    /^(\d{4})-(\d{2})-(\d{2})$/.exec(
      String(value).trim()
    );

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(
    year,
    month - 1,
    day
  );

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  date.setHours(0, 0, 0, 0);

  return date;
}


/*
  Parse the USER INPUT:

  DD-MM-YYYY

  Example:
  15-09-2026

  Returns:
  2026-09-15
*/
export function parseDisplayDate(
  value
) {
  if (!value) {
    return null;
  }

  const match =
    /^(\d{2})-(\d{2})-(\d{4})$/.exec(
      String(value).trim()
    );

  if (!match) {
    return null;
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  const date = new Date(
    year,
    month - 1,
    day
  );

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return `${year}-${String(month).padStart(
    2,
    "0"
  )}-${String(day).padStart(2, "0")}`;
}


/*
  Convert INTERNAL:

  2026-09-15

  to:

  15-09-2026
*/
export function formatDisplayDate(
  value
) {
  const date = parseISODate(value);

  if (!date) {
    return "";
  }

  const day =
    String(
      date.getDate()
    ).padStart(2, "0");

  const month =
    String(
      date.getMonth() + 1
    ).padStart(2, "0");

  const year =
    date.getFullYear();

  return `${day}-${month}-${year}`;
}


/*
  Convert Date object from the native
  picker into INTERNAL format.
*/
export function dateToISO(
  date
) {
  if (!(date instanceof Date)) {
    return null;
  }

  const year =
    date.getFullYear();

  const month =
    String(
      date.getMonth() + 1
    ).padStart(2, "0");

  const day =
    String(
      date.getDate()
    ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}


/*
  Number of days from today.
*/
export function daysUntil(
  value
) {
  const target =
    parseISODate(value);

  if (!target) {
    return null;
  }

  const today =
    todayLocal();

  const difference =
    target.getTime() -
    today.getTime();

  return Math.round(
    difference /
      (1000 * 60 * 60 * 24)
  );
}


export function isOverdue(
  value
) {
  const days =
    daysUntil(value);

  return (
    days !== null &&
    days < 0
  );
}


export function isDueSoon(
  value,
  threshold = 7
) {
  const days =
    daysUntil(value);

  return (
    days !== null &&
    days >= 0 &&
    days <= threshold
  );
}


export function getDueLabel(
  value
) {
  const days =
    daysUntil(value);

  if (days === null) {
    return "No due date";
  }

  if (days < 0) {
    const amount =
      Math.abs(days);

    return amount === 1
      ? "Overdue by 1 day"
      : `Overdue by ${amount} days`;
  }

  if (days === 0) {
    return "Due today";
  }

  if (days === 1) {
    return "Due tomorrow";
  }

  if (days <= 7) {
    return `Due in ${days} days`;
  }

  return `Due ${formatDisplayDate(
    value
  )}`;
}
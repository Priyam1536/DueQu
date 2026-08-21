export default function App() {
  const [screen, setScreen] = useState("login");

  if (screen === "login") {
    return <LoginScreen onLogin={() => setScreen("home")} />;
  }

  return (
    <>
      {screen === "home" && <HomeScreen />}
      {screen === "add" && <AddReminderScreen />}
      {screen === "timeline" && <TimelineScreen />}
      {screen === "profile" && <ProfileScreen />}

      <BottomNavigation
        active={screen}
        setScreen={setScreen}
      />
    </>
  );
}
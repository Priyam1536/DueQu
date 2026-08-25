import AsyncStorage from
  "@react-native-async-storage/async-storage";


const REMINDERS_KEY =
  "@lifeos_reminders";


export async function loadReminders() {

  try {

    const stored =
      await AsyncStorage.getItem(
        REMINDERS_KEY
      );


    if (!stored) {
      return [];
    }


    const parsed =
      JSON.parse(stored);


    if (!Array.isArray(parsed)) {
      return [];
    }


    return parsed;

  } catch (error) {

    console.error(
      "Failed to load reminders:",
      error
    );

    return [];
  }
}


export async function saveReminders(
  reminders
) {

  try {

    await AsyncStorage.setItem(
      REMINDERS_KEY,
      JSON.stringify(reminders)
    );


    return true;

  } catch (error) {

    console.error(
      "Failed to save reminders:",
      error
    );

    return false;
  }
}


export async function clearReminders() {

  try {

    await AsyncStorage.removeItem(
      REMINDERS_KEY
    );


    return true;

  } catch (error) {

    console.error(
      "Failed to clear reminders:",
      error
    );

    return false;
  }
}
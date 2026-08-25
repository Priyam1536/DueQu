import AsyncStorage from
  "@react-native-async-storage/async-storage";


const ACCOUNT_KEY =
  "@lifeos_account";


/* =====================================================
   SAVE ACCOUNT
===================================================== */

export async function saveAccount(
  account
) {

  try {

    await AsyncStorage.setItem(
      ACCOUNT_KEY,
      JSON.stringify(account)
    );

    return true;

  } catch (error) {

    console.error(
      "Failed to save LifeOS account:",
      error
    );

    return false;
  }
}


/* =====================================================
   GET ACCOUNT
===================================================== */

export async function getAccount() {

  try {

    const stored =
      await AsyncStorage.getItem(
        ACCOUNT_KEY
      );


    if (!stored) {
      return null;
    }


    return JSON.parse(
      stored
    );

  } catch (error) {

    console.error(
      "Failed to load LifeOS account:",
      error
    );

    return null;
  }
}


/* =====================================================
   UPDATE PASSWORD
===================================================== */

export async function updatePassword(
  newPassword
) {

  try {

    const account =
      await getAccount();


    if (!account) {
      return false;
    }


    const updatedAccount = {
      ...account,

      password:
        newPassword,
    };


    return await saveAccount(
      updatedAccount
    );

  } catch (error) {

    console.error(
      "Failed to update LifeOS password:",
      error
    );

    return false;
  }
}


/* =====================================================
   CLEAR ACCOUNT
===================================================== */

export async function clearAccount() {

  try {

    await AsyncStorage.removeItem(
      ACCOUNT_KEY
    );

    return true;

  } catch (error) {

    console.error(
      "Failed to clear LifeOS account:",
      error
    );

    return false;
  }
}
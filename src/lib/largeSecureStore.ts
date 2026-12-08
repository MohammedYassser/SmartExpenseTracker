import 'react-native-get-random-values';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as aesjs from 'aes-js';
import * as SecureStore from 'expo-secure-store';

let storageOperation: Promise<void> = Promise.resolve();

export class LargeSecureStore {
  private async _encrypt(key: string, value: string): Promise<string> {
    const encryptionKey = crypto.getRandomValues(new Uint8Array(256 / 8));
    const cipher = new aesjs.ModeOfOperation.ctr(encryptionKey, new aesjs.Counter(1));
    const encryptedBytes = cipher.encrypt(aesjs.utils.utf8.toBytes(value));
    await SecureStore.setItemAsync(key, aesjs.utils.hex.fromBytes(encryptionKey));
    return aesjs.utils.hex.fromBytes(encryptedBytes);
  }

  private async _decrypt(key: string, value: string): Promise<string | null> {
    const encryptionKey = await SecureStore.getItemAsync(key);
    if (encryptionKey === null) return null;
    if (!/^[0-9a-f]{64}$/i.test(encryptionKey) || !/^(?:[0-9a-f]{2})*$/i.test(value)) {
      throw new Error('Invalid encrypted session storage data.');
    }
    const cipher = new aesjs.ModeOfOperation.ctr(
      aesjs.utils.hex.toBytes(encryptionKey),
      new aesjs.Counter(1),
    );
    const decryptedBytes = cipher.decrypt(aesjs.utils.hex.toBytes(value));
    return aesjs.utils.utf8.fromBytes(decryptedBytes);
  }

  async setItem(key: string, value: string): Promise<void> {
    const operation = storageOperation.then(async () => {
      const previousKey = await SecureStore.getItemAsync(key);
      const previousValue = await AsyncStorage.getItem(key);
      try {
        const encrypted = await this._encrypt(key, value);
        await AsyncStorage.setItem(key, encrypted);
      } catch (writeError) {
        const restorationErrors: unknown[] = [];
        try {
          if (previousKey === null) await SecureStore.deleteItemAsync(key);
          else await SecureStore.setItemAsync(key, previousKey);
        } catch (error) {
          restorationErrors.push(error);
        }
        try {
          if (previousValue === null) await AsyncStorage.removeItem(key);
          else await AsyncStorage.setItem(key, previousValue);
        } catch (error) {
          restorationErrors.push(error);
        }
        if (restorationErrors.length > 0) {
          throw new Error('Unable to save encrypted session and restore previous storage.', {
            cause: { writeError, restorationErrors },
          });
        }
        throw writeError;
      }
    });
    storageOperation = operation.catch(() => undefined);
    return operation;
  }

  async getItem(key: string): Promise<string | null> {
    const operation = storageOperation.then(async () => {
      const encrypted = await AsyncStorage.getItem(key);
      if (encrypted === null) return null;
      return this._decrypt(key, encrypted);
    });
    storageOperation = operation.then(() => undefined, () => undefined);
    return operation;
  }

  async removeItem(key: string): Promise<void> {
    const operation = storageOperation.then(async () => {
      await AsyncStorage.removeItem(key);
      await SecureStore.deleteItemAsync(key);
    });
    storageOperation = operation.catch(() => undefined);
    return operation;
  }
}

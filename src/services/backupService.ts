import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as SQLite from 'expo-sqlite';
import { closeDb, DB_NAME, reopenDb } from '../db/client';
import { getTodayISO } from '../utils/dates';

const SQLITE_DIR = `${FileSystem.documentDirectory}SQLite`;
const DB_PATH = `${SQLITE_DIR}/${DB_NAME}`;

export const backupService = {
  async getDatabaseSizeLabel(): Promise<string> {
    try {
      const info = await FileSystem.getInfoAsync(DB_PATH);
      if (!info.exists || typeof info.size !== 'number') {
        return '0 KB';
      }
      if (info.size < 1024 * 1024) {
        return `${Math.max(1, Math.round(info.size / 1024))} KB`;
      }
      return `${(info.size / (1024 * 1024)).toFixed(2)} MB`;
    } catch {
      return '0 KB';
    }
  },

  async exportBackup(): Promise<void> {
    const info = await FileSystem.getInfoAsync(DB_PATH);
    if (!info.exists) {
      throw new Error('Banco de dados ainda não foi criado.');
    }

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      throw new Error('Compartilhamento não disponível neste dispositivo.');
    }

    const dateStr = getTodayISO();
    const exportPath = `${FileSystem.cacheDirectory}pockettrim-backup-${dateStr}.db`;

    await FileSystem.copyAsync({
      from: DB_PATH,
      to: exportPath,
    });

    await Sharing.shareAsync(exportPath, {
      mimeType: 'application/x-sqlite3',
      dialogTitle: 'Exportar Backup do PocketTrim',
    });
  },

  async restoreBackup(): Promise<boolean> {
    const result = await DocumentPicker.getDocumentAsync({
      type: '*/*',
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets?.length) {
      return false;
    }

    const pickedUri = result.assets[0].uri;
    const tempDbName = 'temp_validate_backup.db';
    const tempDbPath = `${SQLITE_DIR}/${tempDbName}`;

    await FileSystem.makeDirectoryAsync(SQLITE_DIR, { intermediates: true });

    await FileSystem.copyAsync({
      from: pickedUri,
      to: tempDbPath,
    });

    // Validate integrity using PRAGMA integrity_check before replacing
    let testDb: SQLite.SQLiteDatabase | null = null;
    try {
      testDb = await SQLite.openDatabaseAsync(tempDbName);
      const check = await testDb.getFirstAsync<{ integrity_check: string }>(
        'PRAGMA integrity_check;'
      );
      if (check?.integrity_check?.toLowerCase() !== 'ok') {
        throw new Error('O arquivo selecionado não é um banco SQLite válido.');
      }

      const tables = await testDb.getAllAsync<{ name: string }>(
        "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('customers', 'orders', 'order_items', 'payments')"
      );
      if (tables.length < 4) {
        throw new Error('O arquivo não contém as tabelas do PocketTrim.');
      }
    } finally {
      if (testDb) {
        await testDb.closeAsync();
      }
    }

    await closeDb();

    await FileSystem.copyAsync({
      from: tempDbPath,
      to: DB_PATH,
    });

    await FileSystem.deleteAsync(tempDbPath, { idempotent: true });
    await reopenDb();

    return true;
  },
};

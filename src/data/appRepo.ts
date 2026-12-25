import type {Repository} from './repository';
import {isTauriRuntime, taskRepo} from './taskRepo';
import {localRepo} from './localRepo';

/** Uses SQLite via Tauri inside native apps, local browser storage in a plain web browser. */
export const appRepo: Repository = isTauriRuntime() ? taskRepo : localRepo;

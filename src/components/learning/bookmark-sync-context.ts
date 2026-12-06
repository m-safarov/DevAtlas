'use client';
import { createContext } from 'react';
import type { BookmarkEdit } from '@/lib/bookmarks';

export const BookmarkSyncContext = createContext<{
  accountId?: string;
  disabled: boolean;
  save?: (edit: BookmarkEdit, saved: boolean) => Promise<boolean>;
}>({ disabled: false });

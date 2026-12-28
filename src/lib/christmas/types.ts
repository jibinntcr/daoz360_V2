export interface ChristmasUserRecord {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  deliveryAddress?: string;
  city?: string;
  state?: string;
  department?: string;
  wishlist?: string;
  photoUrl?: string | null;
  passwordHash: string;
  isAdmin: boolean;
  isActive?: boolean;
  hasPlayed: boolean;
  selectedFriendId: string | null;
  pairedAt: Date | null;
  gameStartedAt: Date | null;
  giftReceived?: boolean;
  giftPhotoUrl?: string | null;
  giftNote?: string | null;
  giftReceivedAt?: Date | null;
  giftSent?: boolean;
  giftSentPhotoUrl?: string | null;
  giftSentNote?: string | null;
  giftSentAt?: Date | null;
  score?: number;
  activityPoints?: Record<string, number>;
  puzzleSolved?: boolean;
  puzzleAttempts?: number;
  puzzleCluesUnlocked?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChristmasSettingsRecord {
  _id: string;
  gameStarted: boolean;
  puzzleEnabled?: boolean;
  startedAt: Date | null;
  updatedAt: Date;
}

export interface ChristmasLogRecord {
  _id: string;
  userId: string | null;
  userName?: string;
  action:
    | 'register'
    | 'login'
    | 'change_password'
    | 'update_profile'
    | 'start_game'
    | 'select_friend'
    | 'upload_gift_photo'
    | 'remove_gift_photo'
    | 'upload_sent_gift_photo'
    | 'remove_sent_gift_photo'
    | 'activity_score'
    | 'puzzle_guess'
    | 'admin_start_play'
    | 'admin_pause_play'
    | 'admin_toggle_puzzle'
    | 'admin_edit_user'
    | 'admin_toggle_active'
    | 'admin_delete_user'
    | 'admin_reset_password'
    | 'admin_import_users'
    | 'admin_export_excel';
  details: string;
  timestamp: Date;
}

export interface ChristmasJwtPayload {
  sub: string;
  phone: string;
  name: string;
  isAdmin: boolean;
  iat: number;
  exp: number;
}

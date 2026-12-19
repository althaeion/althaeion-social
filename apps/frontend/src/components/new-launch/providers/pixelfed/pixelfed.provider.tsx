'use client';

// ALTHAEION (18/12) — Pixelfed (porte de Mixpost, AGPL-3.0) : une legende de 2 000 caracteres au plus ; la photo ou video obligatoire
// est verifiee par le serveur (PixelfedProvider.checkValidity).
import {
  PostComment,
  withProvider,
} from '@gitroom/frontend/components/new-launch/providers/high.order.provider';
import { PixelfedPreview } from '@gitroom/frontend/components/new-launch/providers/pixelfed/pixelfed.preview';
export default withProvider({
  postComment: PostComment.POST,
  minimumCharacters: [],
  SettingsComponent: null,
  CustomPreviewComponent: PixelfedPreview,
  dto: undefined,
  maximumCharacters: 2000,
});

import * as MediaLibrary from 'expo-media-library';
import type { Track } from '@/types';
import { t } from '@/i18n';

export function assetToTrack(asset: any): Track {
  const filename: string = asset.filename ?? asset.displayName ?? 'Unknown';
  const title = filename.replace(/\.[^/.]+$/, '') || t('library.unknownTitle');
  return {
    id: String(asset.id ?? asset.uri ?? Math.random()),
    uri: String(asset.uri),
    title,
    artist: asset.artist ?? t('library.unknownArtist'),
    duration: typeof asset.duration === 'number' ? asset.duration : 0,
    album: asset.albumId ? String(asset.albumId) : undefined,
  };
}

export async function fetchDeviceTracks(): Promise<Track[]> {
  const perm = await MediaLibrary.getPermissionsAsync();
  if (!perm.granted) return [];
  const mediaType = (MediaLibrary as any).MediaType?.audio ?? (MediaLibrary as any).MediaType?.AUDIO ?? 'audio';
  const sortBy = (MediaLibrary as any).SortBy?.creationTime ?? (MediaLibrary as any).SortBy?.CREATION_TIME ?? 'creationTime';
  const media = await (MediaLibrary as any).getAssetsAsync({
    mediaType: mediaType as any,
    first: 500,
    sortBy: [[sortBy as any, false]],
  } as any);
  return (media.assets ?? []).map(assetToTrack);
}

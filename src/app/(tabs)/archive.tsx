import { router } from 'expo-router';

import ArchiveScreen from '@/features/archive/ArchiveScreen';

export default function ArchiveTab() {
  return (
    <ArchiveScreen
      onAlbumPress={(id) => router.push({ pathname: '/archive/album/[id]', params: { id } })}
      onDatePress={(date) => router.push({ pathname: '/archive/date/[date]', params: { date } })}
    />
  );
}

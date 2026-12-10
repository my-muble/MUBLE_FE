import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { resolveMusicId } from '@/features/music/api/musicApi';

import type { ArchiveTrackDetailData } from './api/archiveDetailsApi';

export default function useArchiveTrackRecordAction(detail?: ArchiveTrackDetailData) {
  const trackId = detail?.trackId;
  const recordingId = detail?.recordingId;
  const active = useRef<object | undefined>(undefined);
  const inFlight = useRef(false);
  const [recordPending, setRecordPending] = useState(false);
  const [recordError, setRecordError] = useState<string>();

  useFocusEffect(
    useCallback(() => {
      const token = { trackId, recordingId };
      active.current = token;
      inFlight.current = false;
      setRecordPending(false);
      setRecordError(undefined);
      return () => {
        if (active.current === token) active.current = undefined;
      };
    }, [trackId, recordingId]),
  );

  const onRecordPress = async () => {
    const token = active.current;
    if (!token || inFlight.current || (trackId == null && !recordingId)) return;
    inFlight.current = true;
    setRecordPending(true);
    setRecordError(undefined);
    let opened = false;
    try {
      const musicId =
        trackId != null
          ? String(trackId)
          : await resolveMusicId({
              provider: 'MUSICBRAINZ',
              idType: 'RECORDING',
              id: recordingId!,
            });
      if (active.current !== token) return;
      router.push({ pathname: '/record/create', params: { mode: 'track', musicId } });
      opened = true;
    } catch (cause) {
      if (active.current === token) {
        setRecordError(
          cause instanceof Error
            ? cause.message
            : '곡 정보를 불러오지 못했어요. 다시 시도해 주세요.',
        );
      }
    } finally {
      if (active.current === token && !opened) {
        inFlight.current = false;
        setRecordPending(false);
      }
    }
  };

  return {
    onRecordPress: trackId != null || recordingId ? onRecordPress : undefined,
    recordPending,
    recordError,
  };
}

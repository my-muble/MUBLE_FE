import { StyleSheet, View } from 'react-native';

import { Bone } from '@/components/common/Skeleton';
import { primitiveTokens } from '@/styles';

const { unit } = primitiveTokens;

const AVATAR_SIZE = unit[20];
const COMMENT_HEIGHT = 84;

// 시안 기록하기 스켈레톤 Record/MyRecordItem
export function MyRecordItemSkeleton({
  rating = true,
  comment = true,
}: {
  rating?: boolean;
  comment?: boolean;
}) {
  return (
    <View style={styles.myRecord}>
      {rating && <Bone width={56} height={unit[10]} />}
      {comment && <Bone width="100%" height={COMMENT_HEIGHT} />}
      <Bone width={49} height={unit[12]} />
    </View>
  );
}

// 시안 스켈레톤 Record/OthersRecordItem
export function OtherRecordItemSkeleton({ comment = true }: { comment?: boolean }) {
  return (
    <View style={styles.otherRecord}>
      <Bone width={AVATAR_SIZE} height={AVATAR_SIZE} radius={AVATAR_SIZE / 2} />
      <View style={styles.otherRecordContent}>
        <Bone width={115} height={unit[14]} />
        {comment && <Bone width="100%" height={COMMENT_HEIGHT} />}
        <Bone width={56} height={unit[10]} />
      </View>
    </View>
  );
}

// 시안 스켈레톤 MusicInfo
export function MusicInfoSkeleton() {
  return (
    <View style={styles.musicInfo}>
      <Bone width={48} height={36} />
      <View style={styles.musicMetadata}>
        <Bone width={273} height={18} />
        <Bone width={170} height={unit[14]} />
      </View>
    </View>
  );
}

// 시안 스켈레톤 Record/RecordDetailContent. 첫 줄: 나의 기록은 별점, 타인의 기록은 작성자 정보
export function RecordDetailContentSkeleton({ variant }: { variant: 'mine' | 'others' }) {
  return (
    <View style={styles.detailContent}>
      {variant === 'mine' ? (
        <Bone width={90} height={unit[16]} />
      ) : (
        <Bone width={144} height={unit[24]} />
      )}
      <View style={styles.detailComment}>
        <Bone width={252} height={18} />
        <View style={styles.detailParagraph}>
          <Bone width="100%" height={18} />
          <Bone width={187} height={18} />
        </View>
        <Bone width="100%" height={18} />
      </View>
      <Bone width={60} height={unit[16]} />
    </View>
  );
}

const styles = StyleSheet.create({
  myRecord: {
    gap: unit[12],
    paddingHorizontal: unit[22],
    paddingVertical: unit[24],
  },

  otherRecord: {
    flexDirection: 'row',
    gap: unit[8],
    paddingHorizontal: unit[22],
    paddingVertical: unit[24],
  },

  otherRecordContent: {
    flex: 1,
    gap: unit[4],
  },

  musicInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: unit[12],
    paddingLeft: unit[20],
    paddingRight: unit[22],
    paddingVertical: unit[8],
  },

  musicMetadata: {
    flex: 1,
    gap: unit[4],
  },

  detailContent: {
    gap: unit[20],
    paddingHorizontal: unit[20],
    paddingVertical: unit[16],
  },

  detailComment: {
    width: 298,
    gap: 30,
  },

  detailParagraph: {
    width: 263,
    gap: unit[6],
  },
});

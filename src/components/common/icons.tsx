import Svg, { ClipPath, Defs, Ellipse, G, Path } from 'react-native-svg';

import { semanticTokens } from '@/styles';

// 피그마 컴포넌트 페이지 icon 섹션에서 내보낸 SVG

type IconProps = {
  size?: number;
  color?: string;
};

const DEFAULT_COLOR = semanticTokens.color.icon.tertiary;

const LINE = {
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

function LineIcon({
  size = 24,
  color = DEFAULT_COLOR,
  d,
}: IconProps & {
  d: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={d} stroke={color} {...LINE} />
    </Svg>
  );
}

// Icon/ChevronLeft
export function ChevronLeftIcon(props: IconProps) {
  return <LineIcon {...props} d="M15.6807 20.4824L7.19922 12.001L15.6807 3.51953" />;
}

// Icon/ChevronRight (Sm)
export function ChevronRightSmIcon(props: IconProps) {
  return <LineIcon {...props} d="M9.53027 16.6436L14.1719 12.002L9.53027 7.36035" />;
}

// Icon / Lyrics
export function LyricsIcon({ size = 24, color = DEFAULT_COLOR }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M8.99219 16.8459V8.27609M19.6421 15.7907L19.6269 5.80832M8.99219 8.27609V5.18829L19.6421 2.75977L19.6269 5.80832M8.99219 8.27609L19.6269 5.80832"
        stroke={color}
        {...LINE}
      />
      <Ellipse cx="16.5382" cy="16.0421" rx="3.10459" ry="3.13775" stroke={color} {...LINE} />
      <Ellipse cx="5.88779" cy="17.0831" rx="3.10459" ry="3.13775" stroke={color} {...LINE} />
    </Svg>
  );
}

// Icon (State=Flil / State=Defauit)
export function StarIcon({ size = 24, filled }: Pick<IconProps, 'size'> & { filled: boolean }) {
  const color = filled ? semanticTokens.color.icon.primary : semanticTokens.color.border.subtle;

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M11.5485 3.77819C11.7332 3.40727 12.2668 3.40727 12.4515 3.77819L14.8426 8.57976C14.916 8.72705 15.0577 8.82914 15.2217 8.85276L20.5683 9.62273C20.9813 9.68221 21.1462 10.1852 20.8474 10.474L16.9786 14.2115C16.8599 14.3261 16.8057 14.4913 16.8338 14.6532L17.7471 19.9306C17.8176 20.3383 17.3859 20.6492 17.0164 20.4567L12.2343 17.965C12.0876 17.8886 11.9124 17.8886 11.7657 17.965L6.98356 20.4567C6.61415 20.6492 6.18239 20.3383 6.25294 19.9306L7.16625 14.6532C7.19426 14.4913 7.14011 14.3261 7.02143 14.2115L3.15262 10.474C2.85375 10.1852 3.01867 9.68221 3.43169 9.62273L8.77826 8.85276C8.94227 8.82914 9.08405 8.72705 9.15739 8.57976L11.5485 3.77819Z"
        fill={filled ? color : 'none'}
        stroke={color}
        {...LINE}
      />
    </Svg>
  );
}

const CHECKBOX_BOX =
  'M18.0908 20.5H5.58791C4.48333 20.5 3.5879 19.6046 3.58791 18.5L3.58801 6C3.58802 4.89543 4.48346 4.00001 5.58803 4.00002L18.0908 4.00014C19.1954 4.00015 20.0908 4.89173 20.0908 5.99629C20.0908 9.1612 20.0908 15.2995 20.0908 18.5028C20.0908 19.6074 19.1954 20.5 18.0908 20.5Z';

// CheckboxItem/Check-Box
export function CheckboxIcon({
  size = 24,
  checked,
}: Pick<IconProps, 'size'> & { checked: boolean }) {
  const boxColor = checked ? semanticTokens.color.icon.primary : DEFAULT_COLOR;

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={CHECKBOX_BOX} fill={checked ? boxColor : 'none'} stroke={boxColor} {...LINE} />
      {checked && (
        <Path
          d="M16.5879 9L10.6216 15L8.58789 12.9548"
          stroke={semanticTokens.color.icon.inverse}
          {...LINE}
        />
      )}
    </Svg>
  );
}

// Icon/Check
export function CheckCircleIcon(props: IconProps) {
  return (
    <LineIcon
      {...props}
      d="M15.3166 9.87094L10.8125 14.375L9.27719 12.8397M12 2.5C6.7533 2.5 2.5 6.7533 2.5 12C2.5 17.2467 6.7533 21.5 12 21.5C17.2467 21.5 21.5 17.2467 21.5 12C21.5 6.7533 17.2467 2.5 12 2.5Z"
    />
  );
}

// Lock
export function LockIcon(props: IconProps) {
  return (
    <LineIcon
      {...props}
      d="M7 9V8.02986C7 5.10498 8.99112 2.75 12.0557 2.75C15.1202 2.75 17 5.10498 17 8.02986V9M7 9H6.67969C5.57512 9 4.67969 9.89543 4.67969 11V19C4.67969 20.1046 5.57512 21 6.67969 21H17.4316C18.5362 21 19.4316 20.1046 19.4316 19V11C19.4316 9.89543 18.5361 9 17.4315 9C17.2833 9 17.1379 9 17 9M7 9H17"
    />
  );
}

// Lock (Type=LockOpen)
export function LockOpenIcon(props: IconProps) {
  return (
    <LineIcon
      {...props}
      d="M7 9V8.02986C7 5.10498 8.99112 2.75 12.0557 2.75C14.0321 2.75 15.5157 3.72952 16.3201 5.20971M7 9H6.67969C5.57512 9 4.67969 9.89543 4.67969 11V19C4.67969 20.1046 5.57512 21 6.67969 21H17.4316C18.5362 21 19.4316 20.1046 19.4316 19V11C19.4316 9.89543 18.5361 9 17.4315 9H17H7Z"
    />
  );
}

// Icon/TopBar/SearchButton/Icon/Typing Indicator (더보기 •••)
export function MoreIcon({
  color = semanticTokens.color.icon.secondary,
}: Pick<IconProps, 'color'>) {
  const dot = {
    fill: color,
    stroke: color,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;

  return (
    <Svg width={19.4856} height={3.54321} viewBox="0 0 19.4856 3.54321" fill="none">
      <Path
        d="M17.714 0.5C17.0117 0.5 16.4424 1.06932 16.4424 1.7716C16.4424 2.47389 17.0117 3.04321 17.714 3.04321C18.4163 3.04321 18.9856 2.47389 18.9856 1.7716C18.9856 1.06932 18.4163 0.5 17.714 0.5Z"
        {...dot}
      />
      <Path
        d="M9.9386 0.5C9.23631 0.5 8.66699 1.06932 8.66699 1.7716C8.66699 2.47389 9.23631 3.04321 9.9386 3.04321C10.6409 3.04321 11.2102 2.47389 11.2102 1.7716C11.2102 1.06932 10.6409 0.5 9.9386 0.5Z"
        {...dot}
      />
      <Path
        d="M1.7716 0.5C1.06932 0.5 0.5 1.06932 0.5 1.7716C0.5 2.47389 1.06932 3.04321 1.7716 3.04321C2.47389 3.04321 3.04321 2.47389 3.04321 1.7716C3.04321 1.06932 2.47389 0.5 1.7716 0.5Z"
        {...dot}
      />
    </Svg>
  );
}

// Icon/Pencile
export function PencilIcon(props: IconProps) {
  return (
    <LineIcon
      {...props}
      d="M11 20.8039H20.221M14.6028 5.86796L16.4015 7.45642L18.2002 9.04489M15.4862 4.59315L5.77314 14.95C5.49648 15.245 5.29337 15.6011 5.18031 15.9894L3.81055 20.6937L8.34453 19.2922C8.74203 19.1694 9.10375 18.9518 9.39861 18.6583L19.4375 8.66421C20.5286 7.54002 20.5286 5.71734 19.4375 4.59314C18.3464 3.46895 16.5773 3.46895 15.4862 4.59315Z"
    />
  );
}

// Icon/Trash
export function TrashIcon({ size = 24, color = semanticTokens.color.icon.destructive }: IconProps) {
  return (
    <LineIcon
      size={size}
      color={color}
      d="M4 6.17647H20M10 16.7647V10.4118M14 16.7647V10.4118M16 21H8C6.89543 21 6 20.0519 6 18.8824V7.23529C6 6.65052 6.44772 6.17647 7 6.17647H17C17.5523 6.17647 18 6.65052 18 7.23529V18.8824C18 20.0519 17.1046 21 16 21ZM10 6.17647H14C14.5523 6.17647 15 5.70242 15 5.11765V4.05882C15 3.47405 14.5523 3 14 3H10C9.44772 3 9 3.47405 9 4.05882V5.11765C9 5.70242 9.44772 6.17647 10 6.17647Z"
    />
  );
}

const AVATAR_CIRCLE =
  'M0 18C0 8.05888 8.05888 0 18 0C27.9411 0 36 8.05888 36 18C36 27.9411 27.9411 36 18 36C8.05888 36 0 27.9411 0 18Z';

// Avatar (Size=Sm)
export function AvatarIcon({ size = 36 }: Pick<IconProps, 'size'>) {
  const personColor = semanticTokens.color.icon.primary;

  return (
    <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      <Defs>
        <ClipPath id="avatarClip">
          <Path d={AVATAR_CIRCLE} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#avatarClip)">
        <Path d={AVATAR_CIRCLE} fill={semanticTokens.color.border.subtle} />
        <Path
          d="M18.001 21.4268C21.8698 21.4268 25.3938 22.8625 27.9443 24.7598C29.2179 25.7071 30.2169 26.7467 30.8867 27.7363C31.5695 28.7452 31.8437 29.6024 31.8438 30.209C31.8438 30.9943 31.5753 32.6413 30.9512 34.7412C30.337 36.8074 29.4112 39.2015 28.1738 41.4658C25.6423 46.0983 22.0897 49.7029 17.5938 49.7031C13.1234 49.7031 9.76995 46.1345 7.44238 41.5137C6.30469 39.255 5.47773 36.8637 4.93652 34.7959C4.38877 32.7031 4.15827 31.0365 4.1582 30.2217C4.1582 29.6149 4.43214 28.7564 5.11523 27.7461C5.78524 26.7551 6.78495 25.7145 8.05859 24.7656C10.6094 22.8654 14.1328 21.4268 18.001 21.4268ZM18.001 6.59863C20.6978 6.59864 23.0673 9.2012 23.0674 11.9893C23.0674 14.7104 20.7613 17.1357 18.001 17.1357C15.2406 17.1357 12.9346 14.7104 12.9346 11.9893C12.9346 9.20119 15.3041 6.59863 18.001 6.59863Z"
          fill={personColor}
          stroke={personColor}
          strokeWidth={2.8}
        />
      </G>
    </Svg>
  );
}

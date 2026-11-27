export type DiaryCoverId = 'campus_cafe' | 'library_dusk' | 'spring_walk' | 'night_desk';

export interface DiaryCoverOption {
  id: DiaryCoverId;
  title: string;
  koreanTitle: string;
  caption: string;
  imageUrl: string;
  fallbackGradient: string;
}

export const DIARY_COVERS: DiaryCoverOption[] = [
  {
    id: 'campus_cafe',
    title: 'Morning Café',
    koreanTitle: '오전 캠퍼스 카페',
    caption: 'Warm coffee & sunlit notebook',
    imageUrl: '/src/assets/images/cover_campus_cafe_1795743616272.jpg',
    fallbackGradient: 'from-amber-100 via-stone-100 to-emerald-50',
  },
  {
    id: 'library_dusk',
    title: 'Library Dusk',
    koreanTitle: '노을 진 도서관',
    caption: 'Quiet study under warm lamp light',
    imageUrl: '/src/assets/images/cover_library_dusk_1795743617057.jpg',
    fallbackGradient: 'from-amber-200 via-orange-100 to-slate-200',
  },
  {
    id: 'spring_walk',
    title: 'Campus Walk',
    koreanTitle: '산책길 벤치',
    caption: 'Fresh breeze & afternoon thoughts',
    imageUrl: '/src/assets/images/cover_spring_walk_1795743617649.jpg',
    fallbackGradient: 'from-emerald-100 via-lime-50 to-sky-100',
  },
  {
    id: 'night_desk',
    title: 'Midnight Desk',
    koreanTitle: '밤의 책상',
    caption: 'Calm reflection by the city lights',
    imageUrl: '/src/assets/images/cover_night_desk_1795743618220.jpg',
    fallbackGradient: 'from-slate-800 via-indigo-900 to-amber-100',
  },
];

export function getCoverById(coverId?: string): DiaryCoverOption {
  return DIARY_COVERS.find((c) => c.id === coverId) ?? DIARY_COVERS[0];
}

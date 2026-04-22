import { create } from 'zustand';

type MapViewState = {
  followUser: boolean;
  setFollowUser: (followUser: boolean) => void;
  toggleFollowUser: () => void;
};

export const useMapViewStore = create<MapViewState>((set) => ({
  followUser: true,
  setFollowUser: (followUser) => set({ followUser }),
  toggleFollowUser: () =>
    set((state) => ({
      followUser: !state.followUser,
    })),
}));

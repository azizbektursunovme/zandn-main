/** Things that stand on the shelves of the text pages. None of them is for sale. */
export const ART = {
  phone: { src: '/stage/art/phone.webp', w: 1200, h: 885 },
  mobile: { src: '/stage/art/mobile.webp', w: 609, h: 1200 },
  plane: { src: '/stage/art/plane.webp', w: 1200, h: 707 },
  camera: { src: '/stage/art/camera.webp', w: 1200, h: 794 },
  letter: { src: '/stage/art/letter.webp', w: 985, h: 1200 },
  cloth: { src: '/stage/art/cloth.webp', w: 1200, h: 889 },
  thread: { src: '/stage/art/thread.webp', w: 1200, h: 891 },
  loupe: { src: '/stage/art/loupe.webp', w: 1200, h: 844 },
  bell: { src: '/stage/art/bell.webp', w: 1200, h: 913 },
  wallet: { src: '/stage/art/wallet.webp', w: 1200, h: 1058 },
  box: { src: '/stage/art/box.webp', w: 1200, h: 735 },
  lid: { src: '/stage/art/lid.webp', w: 1200, h: 106 },
} as const;

export type ArtKey = keyof typeof ART;

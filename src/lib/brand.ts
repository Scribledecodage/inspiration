/* Le chapeau du site est un PNG utilisé comme masque : la couleur choisie
   dans Apparence (variable --main-accent) remplit la silhouette. */
export const hatMaskStyle = {
  WebkitMaskImage: 'url(/MyEspace.png)',
  maskImage: 'url(/MyEspace.png)',
  WebkitMaskRepeat: 'no-repeat',
  maskRepeat: 'no-repeat',
  WebkitMaskSize: 'contain',
  maskSize: 'contain',
  WebkitMaskPosition: 'center',
  maskPosition: 'center'
} as const;

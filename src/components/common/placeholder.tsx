import { SEO } from './seo';

export function Placeholder(): JSX.Element {
  return (
    <main className='min-h-screen bg-main-background'>
      <SEO
        title='My Espace — Un réseau social pensé pour rapprocher les gens'
        description='My Espace, le réseau social pensé pour rapprocher les gens.'
        image='/Discussion.jpg'
      />
    </main>
  );
}

// Opening texts and picture come from the server only. An empty text is not shown.
export default function AioHero({ texts }) {
  return (
    <section className="mb-4">
      {texts.heroImage && <img src={texts.heroImage} alt="" className="mb-4 aspect-[16/7] w-full rounded-2xl object-cover" />}
      {texts.heroTitle && <h1 className="text-2xl font-extrabold tracking-tight md:text-4xl">{texts.heroTitle}</h1>}
      {texts.heroSubtitle && <p className="mt-1 text-sm text-muted-foreground md:text-base">{texts.heroSubtitle}</p>}
    </section>
  );
}
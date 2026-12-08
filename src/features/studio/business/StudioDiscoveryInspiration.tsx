import {
  FaCouch,
  FaCut,
  FaGem,
  FaLightbulb,
  FaMagic,
  FaShoppingBag,
  FaTshirt,
} from 'react-icons/fa';

import type { DiscoveryCategory } from './studioDiscovery';

export type StudioInspirationChoice = {
  idea: string;
  category: DiscoveryCategory;
  id: string;
};

type InspirationTile = StudioInspirationChoice & {
  label: string;
  image?: string;
  Icon: typeof FaMagic;
};

const TILES: InspirationTile[] = [
  {
    id: 'outfits',
    label: 'Outfits',
    idea: 'Custom outfit',
    category: 'Clothing',
    image:
      'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=420&h=300&q=78',
    Icon: FaTshirt,
  },
  {
    id: 'furniture',
    label: 'Furniture',
    idea: 'Custom furniture',
    category: 'Furniture',
    image:
      'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=420&h=300&q=78',
    Icon: FaCouch,
  },
  {
    id: 'jewelry',
    label: 'Jewelry',
    idea: 'Custom gold ring',
    category: 'Jewelry',
    image:
      'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=420&h=300&q=78',
    Icon: FaGem,
  },
  {
    id: 'decor',
    label: 'Home decor',
    idea: 'Custom pendant lamp',
    category: 'Home decor',
    image:
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=420&h=300&q=78',
    Icon: FaLightbulb,
  },
  {
    id: 'hairstyles',
    label: 'Hairstyles',
    idea: 'Custom hairstyle',
    category: 'all',
    image:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=420&h=300&q=78',
    Icon: FaCut,
  },
  {
    id: 'accessories',
    label: 'Accessories',
    idea: 'Custom handbag',
    category: 'Accessories',
    image:
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=420&h=300&q=78',
    Icon: FaShoppingBag,
  },
  {
    id: 'anything',
    label: 'Anything custom',
    idea: '',
    category: 'all',
    Icon: FaMagic,
  },
];

export default function StudioDiscoveryInspiration({
  onChoose,
  onCreateFreely,
  selectedId,
}: {
  onChoose: (choice: StudioInspirationChoice) => void;
  onCreateFreely: () => void;
  selectedId?: string | null;
}) {
  return (
    <div className="mt-1 min-w-0">
      <section
        aria-labelledby="fiza-imagine-heading"
        className="relative isolate overflow-hidden rounded-[24px] border border-[#EEE3EC] px-5 py-5 sm:px-7 sm:py-6 lg:px-9"
        style={{
          background:
            'radial-gradient(ellipse at 80% 20%, #F0E0EA 0%, transparent 48%), linear-gradient(115deg, #FFFFFF 18%, #FFF9FA 55%, #F8EEF4 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-[#E9C6D8] opacity-70"
        />
        <div
          aria-hidden="true"
          className="absolute right-14 top-0 hidden h-36 w-36 rounded-full border border-[#EED8D8] lg:block"
        />
        <div className="relative z-10 max-w-[750px] lg:max-w-[69%]">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#8F5C81]">
            Fiza · Business AI Studio
          </p>
          <h1
            id="fiza-imagine-heading"
            className="mt-2 text-[clamp(1.9rem,3.5vw,3.05rem)] font-bold leading-[1.08] tracking-tight text-[#2D2231]"
            style={{ fontFamily: 'Georgia, Cambria, serif' }}
          >
            Imagine anything. <span className="text-[#9D4D7E]">Make it real.</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-5 text-[#6D6071] sm:text-[15px] sm:leading-6">
            From outfits and furniture to jewelry, decor and beyond. Imagine it with Fiza AI, then
            bring it to life through real businesses on Darzee.
          </p>
          <button
            type="button"
            onClick={onCreateFreely}
            className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#DCCBDD] bg-white/90 px-4 py-2.5 text-xs font-extrabold text-[#5F3055] shadow-sm transition hover:bg-[#F6EDF6]"
          >
            <FaMagic aria-hidden="true" /> Create freely instead
          </button>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 right-5 hidden h-[150px] w-[205px] lg:block xl:h-[170px] xl:w-[245px]"
        >
          <div className="absolute right-1 top-0 h-[76%] w-[68%] rotate-[7deg] overflow-hidden rounded-[28px] border-[5px] border-white bg-[#E8D8CC] shadow-xl">
            <img
              src={TILES[1].image}
              alt=""
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="absolute bottom-0 left-0 h-[84%] w-[58%] -rotate-[6deg] overflow-hidden rounded-[28px] border-[5px] border-white bg-[#F4DFE6] shadow-xl">
            <img
              src={TILES[0].image}
              alt=""
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
              className="h-full w-full object-cover"
            />
          </div>
          <FaMagic className="absolute right-0 top-2 text-2xl text-[#B17B9E]" />
        </div>
      </section>

      <nav
        aria-label="Ideas to explore"
        className="mt-2 flex min-w-0 gap-2 overflow-x-auto px-0.5 pb-2 snap-x snap-mandatory"
      >
        {TILES.map((tile) => (
          <button
            key={tile.id}
            type="button"
            onClick={() => onChoose(tile)}
            aria-pressed={selectedId === tile.id}
            className={`group w-[116px] shrink-0 snap-start overflow-hidden rounded-xl border bg-white text-center transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5F3055] sm:w-[130px] lg:min-w-0 lg:flex-1 ${
              selectedId === tile.id
                ? 'border-[#87537C] ring-2 ring-[#87537C]/25 shadow-sm'
                : 'border-[#E8DEE8] shadow-sm hover:border-[#AD82A9]'
            }`}
            aria-label={
              tile.id === 'anything'
                ? 'Describe anything custom'
                : 'Explore ' + tile.label.toLowerCase()
            }
          >
            <span className="relative grid h-[66px] place-items-center overflow-hidden bg-gradient-to-br from-[#F1E6EA] to-[#EDE5F1] sm:h-[76px]">
              <tile.Icon aria-hidden="true" className="text-2xl text-[#8D6C88]" />
              {tile.image && (
                <img
                  loading="lazy"
                  src={tile.image}
                  alt=""
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                  className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              )}
            </span>
            <span className="flex min-h-[33px] items-center justify-center gap-1 px-1.5 py-1.5 text-[11px] font-bold text-[#3A2A3D]">
              {tile.label}
            </span>
          </button>
        ))}
      </nav>
    </div>
  );
}

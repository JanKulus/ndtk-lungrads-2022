import { VOLUMETRIC_EQUIVALENTS_V2022 } from '../engine/lungRads2022';

export function InfographicTab() {
  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-6xl mx-auto space-y-6 pb-8">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Ściągawka kliniczna ACR Lung-RADS v2022 i zasady raportowania NDTK (NFZ / SIMP)
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Wszystkie wymiary podajemy jako średnią średnicę (L + S) / 2 z precyzją do 0,1 mm oraz
            obowiązkową objętość wolumetryczną w pełnych mm³.
          </p>
        </div>

        {/* Main Threshold Matrix */}
        <div className="p-5 rounded-2xl glass-card space-y-3">
          <h2 className="text-sm font-semibold text-sky-700 dark:text-sky-300">
            1. Progi wielkości i kategorii ACR Lung-RADS v2022 (guzki płucne)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-sky-300/15 text-slate-600 dark:text-slate-400 text-left">
                  <th className="py-2.5 pr-4 font-semibold">Typ guzka</th>
                  <th className="py-2.5 pr-4 font-semibold text-teal-700 dark:text-teal-300">
                    Kat. 2 (12 mies.)
                  </th>
                  <th className="py-2.5 pr-4 font-semibold text-amber-700 dark:text-amber-300">
                    Kat. 3 (6 mies.)
                  </th>
                  <th className="py-2.5 pr-4 font-semibold text-orange-700 dark:text-orange-300">
                    Kat. 4A (3 mies.)
                  </th>
                  <th className="py-2.5 font-semibold text-rose-700 dark:text-rose-300">
                    Kat. 4B / 4X (diagnostyka)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/65 dark:divide-sky-300/10 text-slate-800 dark:text-slate-200 font-mono tabular-nums">
                <tr className="hover:bg-sky-500/4 dark:hover:bg-sky-400/6 transition-colors">
                  <td className="py-3 pr-4 font-sans font-semibold text-slate-900 dark:text-slate-100">
                    Lity — wyjściowy
                  </td>
                  <td className="py-3 pr-4">&lt; 6 mm (&lt; 113 mm³)</td>
                  <td className="py-3 pr-4">6 – &lt;8 mm (113–&lt;268)</td>
                  <td className="py-3 pr-4">8 – &lt;15 mm (268–&lt;1767)</td>
                  <td className="py-3">≥ 15 mm (≥ 1767 mm³) -&gt; 4B</td>
                </tr>
                <tr className="hover:bg-sky-500/4 dark:hover:bg-sky-400/6 transition-colors">
                  <td className="py-3 pr-4 font-sans font-semibold text-slate-900 dark:text-slate-100">
                    Lity — nowy
                  </td>
                  <td className="py-3 pr-4">&lt; 4 mm (&lt; 34 mm³)</td>
                  <td className="py-3 pr-4">4 – &lt;6 mm (34–&lt;113)</td>
                  <td className="py-3 pr-4">6 – &lt;8 mm (113–&lt;268)</td>
                  <td className="py-3">≥ 8 mm (≥ 268 mm³) -&gt; 4B</td>
                </tr>
                <tr className="hover:bg-sky-500/4 dark:hover:bg-sky-400/6 transition-colors">
                  <td className="py-3 pr-4 font-sans font-semibold text-slate-900 dark:text-slate-100">
                    Lity — rosnący (&gt;1,5 mm / ≤12 m.)
                  </td>
                  <td className="py-3 pr-4 text-slate-400 dark:text-slate-500">—</td>
                  <td className="py-3 pr-4 text-slate-400 dark:text-slate-500">—</td>
                  <td className="py-3 pr-4">&lt; 8 mm</td>
                  <td className="py-3">≥ 8 mm lub powolny wzrost w kolejnych badaniach -&gt; 4B</td>
                </tr>
                <tr className="hover:bg-sky-500/4 dark:hover:bg-sky-400/6 transition-colors">
                  <td className="py-3 pr-4 font-sans font-semibold text-slate-900 dark:text-slate-100">
                    Częściowo lity (wyjściowy)
                  </td>
                  <td className="py-3 pr-4">Całość &lt; 6 mm</td>
                  <td className="py-3 pr-4">Całość ≥ 6 mm + komp. lita &lt; 6 mm</td>
                  <td className="py-3 pr-4">Komp. lita 6 – &lt;8 mm</td>
                  <td className="py-3">Komp. lita ≥ 8 mm -&gt; 4B</td>
                </tr>
                <tr className="hover:bg-sky-500/4 dark:hover:bg-sky-400/6 transition-colors">
                  <td className="py-3 pr-4 font-sans font-semibold text-slate-900 dark:text-slate-100">
                    Częściowo lity (nowy / rosnący)
                  </td>
                  <td className="py-3 pr-4 text-slate-400 dark:text-slate-500">—</td>
                  <td className="py-3 pr-4">Nowy, całość &lt; 6 mm</td>
                  <td className="py-3 pr-4">Nowa/rosnąca komp. lita &lt; 4 mm</td>
                  <td className="py-3">Nowa/rosnąca komp. lita ≥ 4 mm -&gt; 4B</td>
                </tr>
                <tr className="hover:bg-sky-500/4 dark:hover:bg-sky-400/6 transition-colors">
                  <td className="py-3 pr-4 font-sans font-semibold text-slate-900 dark:text-slate-100">
                    GGN (mleczna szyba)
                  </td>
                  <td className="py-3 pr-4">
                    &lt; 30 mm lub ≥ 30 mm stabilny / powolny wzrost bez komp. litej
                  </td>
                  <td className="py-3 pr-4">Wyjściowy lub nowy ≥ 30 mm</td>
                  <td className="py-3 pr-4 text-slate-400 dark:text-slate-500">—</td>
                  <td className="py-3">Podwojenie wymiaru w ciągu roku -&gt; 4X</td>
                </tr>
                <tr className="hover:bg-sky-500/4 dark:hover:bg-sky-400/6 transition-colors">
                  <td className="py-3 pr-4 font-sans font-semibold text-slate-900 dark:text-slate-100">
                    Przyopłucnowy (gładki, owalny/soczewkowaty/trójkątny)
                  </td>
                  <td className="py-3 pr-4">&lt; 10 mm (&lt; 524 mm³) — typowy WCh</td>
                  <td
                    className="py-3 pr-4 text-slate-600 dark:text-slate-400 font-sans"
                    colSpan={3}
                  >
                    Jeśli ≥ 10 mm, nieregularny lub rośnie -&gt; klasyfikuj wg progów guzka litego.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400 pt-1">
            <strong className="text-slate-800 dark:text-slate-200">Kategoria 1 (ujemne):</strong>{' '}
            brak guzków lub guzki z łagodnymi zwapnieniami (całkowite, centralne, warstwowe,
            popcorn) lub tłuszczem (ziarniniak / hamartoma).{' '}
            <strong className="text-slate-800 dark:text-slate-200">Kategoria 4X:</strong> guzek Kat.
            3 lub 4 z dodatkowymi cechami podejrzanymi (spikulacja, podwojenie GGN w rok, powiększone
            węzły chłonne ≥15 mm przy guzku ≥Kat. 3).
          </div>
        </div>

        {/* 3-Column Special Modules Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Atypical Cysts */}
          <div className="p-4 rounded-2xl glass-card space-y-2">
            <h3 className="text-[13px] font-semibold text-purple-700 dark:text-purple-300">
              2. Torbiele atypowe płuc (T)
            </h3>
            <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 list-disc pl-4 leading-relaxed">
              <li>
                <strong className="text-slate-900 dark:text-slate-100">
                  Torbiele cienkościenne (&lt;2 mm), jednokomorowe:
                </strong>{' '}
                bez kategorii Lung-RADS.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">Kat. 4A:</strong> torbiel
                grubościenna (≥2 mm, pogrubienie jednolite, asymetryczne lub guzkowe) albo
                wielokomorowa (wyjściowa/nowa).
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">Kat. 4B:</strong> wzrost
                wymiaru torbieli, pogrubienie ściany, przybytek przegród/komór, nowe zagęszczenie lub
                guzek przyścienny lity/part-solid ≥8 mm.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">Stepped management:</strong>{' '}
                stabilna Kat. 4A po ≥3 mies. -&gt; spadek do{' '}
                <strong className="text-slate-900 dark:text-slate-100">Kat. 3</strong>; stabilna Kat.
                3 po ≥6 mies. -&gt; spadek do{' '}
                <strong className="text-slate-900 dark:text-slate-100">Kat. 2</strong>.
              </li>
            </ul>
          </div>

          {/* Airways Module D */}
          <div className="p-4 rounded-2xl glass-card space-y-2">
            <h3 className="text-[13px] font-semibold text-sky-700 dark:text-sky-300">
              3. Drogi oddechowe (Moduł D)
            </h3>
            <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 list-disc pl-4 leading-relaxed">
              <li>
                <strong className="text-slate-900 dark:text-slate-100">Podsegmentowe:</strong>{' '}
                zawsze <strong className="text-slate-900 dark:text-slate-100">Kat. 2</strong>.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">Segmentowe i wyższe</strong>{' '}
                (płatowe, główne, tchawica): wyjściowe lub nowe -&gt;{' '}
                <strong className="text-slate-900 dark:text-slate-100">Kat. 4A</strong>.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">
                  Z zawartością powietrza
                </strong>{' '}
                (obraz zalegającej wydzieliny): obniża do{' '}
                <strong className="text-slate-900 dark:text-slate-100">Kat. 2</strong>.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">
                  WYJĄTEK od stepped management:
                </strong>{' '}
                zmiana utrzymująca się w kontroli po 3 mies. eskaluje do{' '}
                <strong className="text-slate-900 dark:text-slate-100">Kat. 4B</strong> (nigdy nie
                spada do 3!).
              </li>
            </ul>
          </div>

          {/* Inflammatory Module Z & Kat. 0 */}
          <div className="p-4 rounded-2xl glass-card space-y-2">
            <h3 className="text-[13px] font-semibold text-violet-700 dark:text-violet-300">
              4. Zmiany zapalne (Moduł Z) i Kat. 0
            </h3>
            <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 list-disc pl-4 leading-relaxed">
              <li>
                <strong className="text-slate-900 dark:text-slate-100">
                  Kat. 0 (kontrola 1–3 mies.):
                </strong>{' '}
                konsolidacja zapalna, liczne (&gt;6) nowe guzki, nowy duży guzek lity w krótkim
                odstępie, aktywne drzewo w pąkach.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">Kat. 2:</strong> przewlekłe /
                drobne drzewo w pąkach bez cech nowotworu.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">Kat. 0 techniczna:</strong>{' '}
                badanie niediagnostyczne lub brak wcześniejszych badań TK niezbędnych do porównania.
              </li>
            </ul>
          </div>
        </div>

        {/* Stepped Management, Modifier S, Template 2 Rules */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl glass-card space-y-2.5">
            <h3 className="text-[13px] font-semibold text-emerald-700 dark:text-emerald-300">
              5. Stepped Management i zasady porównania w Szablonie 2
            </h3>
            <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 list-disc pl-4 leading-relaxed">
              <li>
                <strong className="text-slate-900 dark:text-slate-100">
                  Kat. 3 stabilna ≥6 mies. -&gt; Kat. 2
                </strong>{' '}
                (powrót do corocznego NDTK za 12 mies.).
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">
                  Kat. 4A stabilna ≥3 mies. -&gt; Kat. 3
                </strong>{' '}
                (kontrola za 6 mies.), z wyjątkiem przetrwałej zmiany wewnątrzoskrzelowej (eskalacja
                do 4B).
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">
                  Definicja wzrostu (v2022):
                </strong>{' '}
                wzrost średniej średnicy &gt;1,5 mm w ciągu ≤12 miesięcy.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">
                  Porównanie w Szablonie 2:
                </strong>{' '}
                dla każdego guzka podajemy wcięty wiersz{' '}
                <code className="font-mono text-sky-700 dark:text-sky-300">Porównanie:</code> z
                poprzednią śr., wyjściową śr., odstępem, zmianą obj. (%) i VDT, osobną sekcję{' '}
                <code className="font-mono text-sky-700 dark:text-sky-300">Nowe guzki:</code> oraz{' '}
                <code className="font-mono text-sky-700 dark:text-sky-300">
                  Zmiany, które ustąpiły:
                </code>
                .
              </li>
            </ul>
          </div>

          <div className="p-4 rounded-2xl glass-card space-y-2.5">
            <h3 className="text-[13px] font-semibold text-amber-700 dark:text-amber-300">
              6. Modyfikator S i reguła „Znane/stabilne — bez S”
            </h3>
            <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 list-disc pl-4 leading-relaxed">
              <li>
                <strong className="text-slate-900 dark:text-slate-100">
                  Główne wskazania do S:
                </strong>{' '}
                umiarkowana/ciężka rozedma, ILD/włóknienie, umiarkowany/duży płyn w opłucnej lub
                osierdziu, umiarkowane/ciężkie CAC, aorta ≥42 mm, pień płucny ≥31 mm, AAA ≥30 mm,
                izolowane węzły ≥15 mm, guz śródpiersia, tarczyca ≥15 mm, wątroba &gt;10 mm,
                nadnercze ≥10 mm lub &gt;10 HU, podejrzana zmiana nerki.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">Wyjątek węzłowy:</strong>{' '}
                powiększone węzły ≥15 mm przy guzku ≥Kat. 3 to{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  eskalacja do 4X, NIE Modyfikator S
                </strong>
                .
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">Reguła zakładowa:</strong>{' '}
                znane, wcześniej zdiagnozowane i stabilne znalezisko NIE otrzymuje Modyfikatora S
                (odznacz w Kroku 8).
              </li>
            </ul>
          </div>
        </div>

        {/* Compact Volumetric Reference Strip */}
        <div className="p-4 rounded-2xl glass-card space-y-2.5">
          <h3 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
            7. Równoważniki objętościowe ACR Lung-RADS v2022
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
            {VOLUMETRIC_EQUIVALENTS_V2022.map((v) => (
              <div
                key={v.diameterMm}
                className="glass-subcard p-2.5 rounded-xl text-center"
              >
                <div className="text-xs font-mono text-sky-700 dark:text-sky-300 font-semibold tabular-nums">
                  {v.diameterMm} mm
                </div>
                <div className="text-sm font-mono text-slate-900 dark:text-slate-100 font-bold tabular-nums mt-0.5">
                  {v.volumeMm3} mm³
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

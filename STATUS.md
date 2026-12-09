Frissítve: 2026-12-09 (Night shift a jóváhagyott forgatókönyv kapuval, DECISIONS 217 és 218, Phase 11 5. tétel kész; az Instagram tétel, DECISIONS 216, Phase 11 4. tétel kész; minden log átolvasva, a hosszú 3D videó ellenőrzése másodpercek alatt, DECISIONS 215; új thumbnail képmodell: Seedream 5.5 OpenRouteren, DECISIONS 214; a jelenetterv nem bukik el apróságon, DECISIONS 213; az első kézzel készült videó javításai, DECISIONS 209 és 212 között; az Identity célja, DECISIONS 207 és 208; thumbnail 429 javítás, DECISIONS 206; a következő lépés mindig látszik, DECISIONS 203 és 204, Phase 11 2. tétel kész; az új menü, DECISIONS 202; sorrend: előbb a napi használat, DECISIONS 201; stratégia, DECISIONS 199 és 200)

Frissítve: 2026-12-09 (az Instagram tétel, DECISIONS 216, Phase 11 4. tétel kész; minden log átolvasva, a hosszú 3D videó ellenőrzése másodpercek alatt, DECISIONS 215; új thumbnail képmodell: Seedream 5.5 OpenRouteren, DECISIONS 214; a jelenetterv nem bukik el apróságon, DECISIONS 213; az első kézzel készült videó javításai, DECISIONS 209 és 212 között; az Identity célja, DECISIONS 207 és 208; thumbnail 429 javítás, DECISIONS 206; a következő lépés mindig látszik, DECISIONS 203 és 204, Phase 11 2. tétel kész; az új menü, DECISIONS 202; sorrend: előbb a napi használat, DECISIONS 201; stratégia, DECISIONS 199 és 200)

End goal: helyben telepíthető asztali app, ami egy YouTube videót végigvisz ötlettől kész MP4-ig, a user saját gépén és kulcsaival, a HyperFrames motorral és a teljes HyperFrames registry katalógussal (234 komponens, DECISIONS 130).

Fázisok (PRD 13): 0 pipeline Node-ra (**kész**) · 1 Tauri váz, onboarding, config és kulcstár, LLM (**kész, PR #2**) · 2 teljes menet a UI-ban (**kész, 2026-10-06, PR a main felé, merge-ölve**) · 3 pilot (**kész, 2026-10-07, PR #5**) · 4 kiadás (README kész; a többi később).

## Now (2026-12-09, Night shift a jóváhagyott forgatókönyv kapuval, DECISIONS 217, Phase 11 5. tétel kész)

- **Csak az a videó készül éjjel, aminek a forgatókönyvét te hagytad jóvá.** A jóváhagyás a Script fül Approve gombja (`scriptApproved`, DECISIONS 203). Az app kétszer nézi meg: amikor a lista megjelenik, és közvetlenül a videó indítása előtt. Ha közben átírtad és elmentetted a forgatókönyvet, a jóváhagyás elveszett, és a videó nem készül el.
- **Éjjel soha nem ír forgatókönyvet,** nem hagy jóvá forgatókönyvet, és nem kutat. A jóváhagyás nélküli videóhoz egyetlen parancs sem megy.
- **Bármilyen formátum:** a "Shorts first" (DECISIONS 200) helyett minden jóváhagyott videó be van pipálva, 16:9 és 9:16 egyformán, a playlist sorrendjében. Minden sor mutatja a formátumot, a hosszt, és hogy mennyi idő elkészíteni (ennek a gépnek a mért idejeiből, csak a hátralévő lépések). A jóváhagyás nélküli videó szürke, nem pipálható, mellette az ok és egy "Approve the script" link.
- **A kártya Start előtt:** hány videó fut és milyen formátumban, összesen mennyi idő, hány vár forgatókönyv jóváhagyásra, és az ElevenLabs kredit (karakterenként egy). Ha több mint 8 óra, kiírja, hány fér bele egy éjszakába. Avatar: reggelre vár, HeyGen és fizetős klip éjjel soha.
- **Elfogyott kvóta nem állítja meg az éjszakát:** ha egy fizetős szolgáltatás azt mondja, nincs kvóta vagy kredit, vagy erős sebességkorlát van, az a videó "Waits for you" lesz a szolgáltatás saját mondatával, és jön a következő videó. Éjjel a fizetős hang kvóta esetén nem cserélődik az ingyenes hangra (nappal továbbra is igen).
- **Reggel:** Ready, Waits for you, Failed, mint eddig, és egy új sor: "N videos were skipped: their script is not approved yet.", alatta minden kihagyott videó egy "Approve the script" gombbal, ami a Script fület nyitja. A preview-t továbbra is az éjszakai műszak hagyja jóvá a render miatt, a megjegyzéssel, hogy senki nem nézte meg. Semmi nem kerül fel, semmi nem megy ki.
- **Kód:** `app/src/lib/night.ts` (`runShift`, `planLines`, `nightPlan`), `app/src/lib/NightShift.svelte`, `runner/channels/night.mjs` (`nightNeeds`, `prepareForNight`), `videoRun.ts` (`night` jelző), `make-voice` (`waitOnQuota`).
- **Tesztek:** `runner/night.test.mjs` 14 jó. `npm test` 871 teszt, 847 jó, 23 kihagyva, 1 hiba: a `tools.test.mjs` egy időzítéses tesztje a teljes futás terhelése alatt; egyedül futtatva 13 jó, ehhez a munkához nem nyúltam. `npm run check` 0 hiba. Rust nem változott. Böngészős mock `?night=1`: egy 12 perces 16:9 lecke és két Short; a lecke és az egyik Short jóváhagyva a Script fülön, mindkettő elkészült, a harmadik Short egyetlen parancsot sem kapott, és reggel vár a gombjával.
- **Következő lépés:** Zoltán ma éjjel kipróbálja egy hosszú leckén és egy vagy két Shorton. A hook változatok promptja tartva, nincs döntés; a felhős render (6. tétel) később.

## Now (2026-12-08, Instagram Trial Reel, DECISIONS 216, Phase 11 4. tétel kész)

- **Minden Short Instagram Trial Reel is, ugyanabból az MP4-ből.** Nincs új render. Az app csak szöveget készít: semmit nem posztol, semmit nem küld a ManyChatnek vagy a GoHighLevelnek, nincs Instagram belépés.
- **Hol találod:** a Short Your video fülén, a YouTube rész alatt: "Instagram Trial Reel" blokk. Benne: a caption, a komment kulcsszó, a DM szöveg, a "ManyChat Bot Fields" (keyword, link, dm_text, offer_name), a borítókép javaslat, és a "Post it as a Trial Reel" lépései, mindegyik mellett Copy. Ugyanez fájlban a videó mellett: `out/video-<időbélyeg>.instagram.txt`. Settings, Import & Export is felsorolja.
- **A caption:** egy hook sor, két-négy rövid sor, "Comment CHECKLIST and I'll send you the free GoHighLevel starter checklist.", legfeljebb 5 hashtag. Affiliate célnál az első sor az affiliate mondat, a "more" fölött. Link nincs a captionben: azt a DM viszi.
- **AI:** rendereléskor szabály alapján készül (AI nélkül is megvan), a fül megnyitásakor egyszer magától megírja az AI, és van "Write it again with AI" gomb. Ha nincs AI, egy mondat mondja, hogy szabály alapján készült.
- **Kulcsszó:** a cél kulcsszava (a videó saját célja, különben az Identityé). Ha a célnak nincs, javaslat, és kiírja, hogy javaslat. Cél nélkül nincs kulcsszó és DM, egy link visz az Identity, Goal oldalra.
- **Figyelmeztetés a kártyán:** ha a videó 3 percnél hosszabb (a Trial Reel nem jut el a nem követőkhöz), 4 GB-nál nagyobb, vagy nem 9:16. A render nem változott.
- **16:9-es videó:** csak egy csendes sor: "Instagram takes 9:16 videos. Make a Short of this topic for Instagram."
- **YouTube AI címke:** avatarral készült videónál egy csendes sor a YouTube részen: jelöld be az "Altered or synthetic content" kérdésnél, hogy Yes.
- **Identity, Goal:** új Instagram rész: handle és fiók típus, a Creator az ajánlott, egy mondatban. A kulcsszó és a DM a cél fölötte, nem kérdezi kétszer.
- **Tesztek:** `runner/instagram.test.mjs` 16 jó. `npm test` és `cargo test`: lásd a merge utáni sort. Böngészős mock: ZG C2C Short CHECKLIST kulcsszóval (Copy gombok működnek), 16:9 lecke a csendes sorral, cél nélküli Identity Shortja.
- **Következő lépés:** a hook változatok és az állítások ellenőrzése (`reports/prompts/ITV-hook-variants-prompt.md`), utána a Night shift a jóváhagyott forgatókönyv kapuval.

## Now (2026-12-08, minden log átolvasva, a hibák javítva, DECISIONS 215)

- **Az 1. lecke ellenőrzése:** a ZG C2C 1. lecke (explainer-3d, 80 jelenet) buildje tizenegyszer bukott el ezzel: "Check did not finish within its deadline". Az ok: a motor minden hangnál megnézi, változtathatja-e egy animáció a hangerőt, és a 3D jelenetek rajzoló objektuma (egy setter) gyanús volt neki, ezért az egész videót végiglépte 60 kocka per másodperccel, minden lépésnél 3D rajzolással. Most a rajzolás egy metóduson megy, a kép ugyanaz. Az 1. lecke másolatán a teljes ellenőrzés 25 másodperc, 0 hiba (eddig 120 másodperc után elbukott). Ugyanez a javítás a stick-world, archive-collage, night-case-file és Soft Clay presetekben. A renderben is gyorsít.
- **Ha egy ellenőrzés mégis kifut az időből,** a pillanatokat két félben nézi újra, kell esetén tovább felezve.
- **Ha egyik AI sem válaszol,** a hibaüzenet most megmondja szolgáltatásonként, miért (például: DeepSeek: no credit left, Grok: no model). Ha várással nem javul, nem írja azt, hogy "Try again later", hanem hogy tölts fel kreditet vagy válassz másik AI-t a Settings, AI Apps oldalon.
- **A többi log:** errors.log, a napi logok (IdeaToVideo és RecCut), a projektek log.txt fájljai december 1 óta. Minden más hiba már javítva volt korábban (RecCut "Cannot allocate memory", a render 42 GB ideiglenes képe, "Pick a model", a jelenetterv), vagy nem az app hibája (nincs kredit, Gemini napi kvóta, ElevenLabs khmer, Stop gomb). A thumbnail hibákhoz nem nyúltam.
- **Tesztek:** npm test 846 teszt, 844 jó, 2 kihagyva, 0 hiba. Új tesztek: `runner/build.test.mjs`, `runner/presets.test.mjs`, `runner/reliability.test.mjs`.
- **Következő lépés:** Zoltán telepíti az új installert, és az 1. leckén megnyomja a Build gombot; utána render.

## Now (2026-12-08, új thumbnail képmodell, DECISIONS 214)

- **Alapértelmezett képmodell:** Seedream 5.5 OpenRouteren keresztül, a meglévő OpenRouter kerettel. Ára kb. 2 cent képenként, saját fotóval fotónként kb. 1 cent több; három thumbnail fotó nélkül kb. 6 cent. Elfogad referencia fotót (legfeljebb 3). Választható még: Seedream 5.0 Flash (OpenRouter, kicsit olcsóbb), Qwen Image 3 (OpenRouter, éles részletek), Seedream 5.5 Kie AI-on, a két Gemini modell, és az ingyenes "Made by code". Mindegyik alatt egy sor az árral.
- **Szabályok, mint DECISIONS 206:** nincs kredit vagy elérte a kulcs a költési limitet: azonnal megáll, egy mondattal. Valódi sebességkorlát: legfeljebb 2 újrapróba, a job összesen legfeljebb 60 másodpercet vár. Ha egy fizetős kérésre nem jön válasz, soha nem küldi újra, a többit kód rajzolja. A képjob külön sávon fut, a forgatókönyvet nem blokkolja.
- **A szöveg és a képötlet** a user saját AI láncán megy (DeepSeek az első). AI nélkül a címből: a saját kérdése ("What Is GoHighLevel?"), utána a legerősebb szavai. A képleírás soha nem nevez meg valós személyt, márkát vagy művészt.
- **Az ingyenes thumbnail most:** mély mező a Brand fő színében, 3 vagy 4 nagy, vastag, nagybetűs szó a Brand betűtípusával, a kulcsszó a legélénkebb Brand színű blokkon, mellette a user kivágott fotója fehér körvonallal (a gépen készül), vagy fotó nélkül egy témához illő ikon egy körben. Három elrendezés, mindhárom más. A szavak 108 és 130 pixel között, ez a YouTube 168 pixeles telefonos listáján 14 és 17 pixel: olvasható.
- **Őszinte eredmény:** ha a fizetős modell elbukott és a kép ingyen készült, a kép alatt ott áll: "Made free, drawn by code", az okkal, és egy gomb: "Try Seedream 5.5 through OpenRouter again", ami csak azt az egy képet kéri újra. Ellenőrizve a böngészős mockban (`?nocredit=1`).
- **Licenc napló:** minden fizetős kép bekerül az `assets_license.json`-ba (modell, prompt, ár, dátum).
- **Valós próba:** egy Seedream 5.5 thumbnail a "How to Stop Wasting Time on Busywork" teszt címre: 62 másodperc, 0,02 USD, a szöveg "Reclaim Your Hours". Telefon méretben is jól olvasható. A ZG C2C videó thumbnailjeihez nem nyúltam.
- **Tesztek:** npm test 840 teszt, 837 jó, 3 kihagyva, 0 hiba (a merge előtt); npm run check 0 hiba; cargo test 57 jó. Új tesztek: `runner/thumbnail-model.test.mjs`.
- **Következő lépés:** Zoltán megnyomja a Make 3 thumbnails gombot egy valódi videón (Seedream 5.5, egy saját fotóval kb. 8 cent), és megnézi, jó-e az arc. Utána Phase 11 Instagram tétele.

## Now (2026-12-08, a jelenetterv nem bukik el apróságon, DECISIONS 213)

- **Mi volt:** egy új ZG C2C videón a Scenes háromszor egymás után elbukott. Az AI terve kész volt, de két javítókör után is maradt benne egy 7 szavas felirat (6 fér), egy 4 szavas listaelem (3 fér), vagy egy sablon 6-szor (5 a határ). Ilyenkor az egész kifizetett terv elveszett, és hiba lett a vége.
- **Most:** a túl hosszú feliratot a kód rövidíti, tagmondatnál ("One strange question"), és a táblázat kiírja, mit rövidített. A sablon ismétlése csak figyelmeztetés. Ha a terv mégsem megy át, nincs második fizetős próba: azonnal elkészül az ingyenes terv, egy mondattal a Preview fülön. A Scenes lépés így nem ér véget hibával.
- **Tesztek:** npm test 830 teszt, 828 jó, 2 kihagyva, 0 hiba. A hibás videó másolatán, hamis AI-val: 3 hívás, utána az ingyenes terv, 49 jelenet.
- **Következő lépés:** Zoltán újra megnyomja a Plan again with AI gombot a videón; az 1. lecke befejezése a lenti lépések szerint.

## Now (2026-12-08, az első kézzel készült videó javításai, DECISIONS 209 és 212 között)

A ZG C2C 1. lecke ("What Is GoHighLevel?") közben látott hibák javítva, nyolc részben (`reports/prompts/ITV-first-video-fixes-prompt.md`).

- **Render (1., 2. és 3. rész, DECISIONS 209):** a render streamel, nem kell 40 GB ideiglenes kép. Ha mégis kevés a hely, egy felvevővel újrapróbálja, és csak akkor szól egy mondatban, mennyi kell és mennyi van. A csík a motor saját eseményeit olvassa (kép N/M, kép per másodperc, hátralévő idő), nincs több hamis 95 százalék. Draft 15 kép per másodperc. A render külön sávban fut, alacsonyabb prioritással, közben a többi videón lehet dolgozni.
- **AI lánc (4. rész, DECISIONS 210 és 211):** a halott kulcs (nincs kredit, nincs modell, kvóta vége) egy órára kimarad, egyszer szól róla. A DeepSeek az első minden szöveges lépésben, minden Identitynél, utána a Gemini. Groq és Mistral ingyenes szint hozzáadva. Kulcs mellé magától választ modellt. A sorrend a Settings, Which AI oldalon állítható. A képellenőrzés az első olyan kulccsal megy, ami lát képet (OpenRouter Qwen3 VL, utána Gemini), és kiírja, melyikkel. A kínai modellek (Qwen, Kimi, GLM, MiniMax) OpenRouteren, árral.
- **Ingyenes jelenetterv (5. rész, DECISIONS 212):** AI nélkül a preset saját formáit keveri (összehasonlítás, lépcső, lépések, csempék), soha nem ugyanaz a sablon kétszer egymás után, soha nem ugyanaz a szöveg két jelenetben. Legfeljebb három kulcsot próbál, és megmondja, mi történt valójában. A Scenes fül szól, ha az ingyenes terv készült, egy "Plan again with AI" gombbal. A `ui_crash` javítva.
- **Preview (6. rész, DECISIONS 212):** minden kép alatt látható Edit: a jelenet szövege, típusa, az avatar be vagy ki, egy Update. Az Update soha nem hív AI-t, és csak a megváltozott jelenetek képét készíti újra. Ingyenes kódos ellenőrzés minden build után (levágott szöveg, kilógó szöveg, üres kép). Az AI képellenőrzés alapból ki van kapcsolva, időkorláttal fut, és azonnal megáll, ha nincs válasz. Valós builden ellenőrizve: egy jelenet szövegének cseréje után az Update 1 képet készített újra, nem 6-ot.
- **Avatar (7. rész, DECISIONS 212):** minden avatar klip a szavakhoz van vágva. Az 1. lecke Closing klipje 41,4 másodperc helyett 2,9: a maradék a TRIGGER klip és a záróképernyő alatt futott volna, néma mozgó fejjel. A már elkészült klipekhez "Cut to the words (free)" gomb. A "When it speaks" listában ott a nyitás, minden komment hívás, amit a narrátor mond, és a zárás. A kész komment klipek (GUIDE, COURSE, TRIGGER) látszanak lejátszóval, másikra cserélhetők (HeyGen klip vagy saját felvétel), vagy kivehetők: a narráció ingyen újra összeáll, a jelenetek maradnak. Minden klipnél Remove. Az alapértelmezett look a recept lookja; a HeyGen lista nem adta vissza, ezért "Previously created" néven jelenik meg.
- **Videó törlése (8. rész, DECISIONS 212):** Delete gomb a ONE Video listán és a Today Latest videos listáján, egy kérdés, utána a mappa a Lomtárba kerül, soha nem törlődik véglegesen.
- **Nyitva:** az ingyenes terv még nem tesz arcot (avatar vagy felvétel) és B-rollt a kártyák közé, csak a preset rajzolt formáit keveri.
- **Tesztek:** npm test 828 teszt, 826 jó, 2 kihagyva, 0 hiba; npm run check 0 hiba; cargo test 57 jó; a valós e2e render 56 lépése jó (25,3 s videó 61,1 s alatt); a részleges Update valós builden 1 képet készített újra 6 helyett. Az installer a worktree-ből épült, a fő checkout nsis mappájában az egyetlen fájl.
- **Következő lépés:** Zoltán befejezi a ZG C2C 1. leckét kézzel ezekkel a javításokkal; ami ott kiderül, az jön először. Utána Phase 11 Instagram tétele.

## Now (2026-12-08, az Identity célja, DECISIONS 207 és 208, Phase 11)

- **Hol állítod be:** Identity, Goal (a Recipe után). Négy fajta: Free lead magnet, Paid offer, Affiliate link, Just subscribe. Mezők: a neve a saját szavaiddal, a link, egy mondat arról, mit kap a néző, és egy nem kötelező komment kulcsszó (a 15 CTA kulcsszó közül). Egy kattintással kitölthető abból, ami már megvan: a YouTube Channel varázsló ajándék, kurzus vagy weboldal linkje, a régi Landing page mezők, egy komment hívás ajánlata. Alatta élőben látszik a leírás első sora és a rögzített komment.
- **Minden videó magától használja:** a forgatókönyv utolsó hívása a cél hívása (link soha nem hangzik el), a leírás első sora a cél linkje, a Publishing Cardon új rögzített komment van másolásra készen (a Your video fülön Copy gombbal), a comments.txt megmondja, melyik kulcsszóra mit válaszolj. Affiliate esetén a leírásban és a kommentben: "Affiliate link: I may earn a commission."
- **Egy videónak lehet saját célja:** a Script fülön, egy helyen ("Set a goal for this video", "Use the Identity's goal"). Nélküle az Identity célja él.
- **Átköltözés:** a régi Landing URL és "What viewers get there" egyszer átkerül a célba (free lead magnet), a Landing page mezők eltűntek a YouTube Channel oldalról, egy sor mutat az Identity, Goal oldalra. A régi videók működnek tovább.
- **Today:** cél nélküli Identitynél egy csendes sor: "Set the goal of this Identity". Semmit nem blokkol, a videó cél nélkül is elkészül.
- **ZG C2C rögzített komment (mockban, a teszt linkkel):** "Get the free GoHighLevel starter checklist: https://zoltangero.com/ghl-checklist" és alatta "The first ten things to set up in GoHighLevel, in order. Or comment CHECKLIST and I'll send you the link." A valódi linket és mondatot Zoltán írja be az Identity, Goal oldalon.
- **Új sorrend (DECISIONS 208):** a kézi tesztek és javításaik után 1. a cél (kész), 2. Instagram, 3. Night shift a forgatókönyv kapuval, 4. felhős render. A zenei hangulatok a "Later" listára kerültek.
- **Tesztek:** `npm test` 796 teszt, 793 jó, 0 hiba; `npm run check` 0 hiba; `cargo test` 53 jó. Kód: `runner/goal/`, `app/src/lib/goal/`.
- **Következő lépés:** a kézi tesztek javításai (`reports/prompts/ITV-first-video-fixes-prompt.md`), utána Phase 11 Instagram tétele.

## Now (2026-12-07, Make thumbnails és a 429, DECISIONS 206)

- **Mi történt 12:04-kor:** a Gemini képmodell minden hívásra HTTP 429-et adott, képenként 7 újrapróba, 7 perc 40 másodperc semmiért, és közben a forgatókönyv és a research ugyanarra a kulcsra várt. A napló alapján (21 darab 429 nyolc perc alatt, 45 és 60 másodperces várás után is) a Gemini kulcs ingyenes szintjén nincs képkvóta. Képekhez a kulcsra számlázást kell bekapcsolni a Google AI Studióban.
- **Most:** a 429-et a válasz szövegéből olvassa az app (`readLimit`). Elfogyott kvóta: azonnal megáll, a 2. és 3. képet már nem kéri, mindhárom thumbnail ingyen készül a Brand színeivel, és egy mondat mondja, miért. Valódi sebességkorlát: legfeljebb 2 újrapróba, a thumbnail job összesen legfeljebb 60 másodpercet vár. Az 5xx marad a régi türelemmel.
- **A thumbnail soha nem blokkolja a forgatókönyvet:** a képjob külön sávon fut (`gemini@... pictures`, `jobs.rs`).
- **Minden fizetős hívás így működik:** Gemini hang, ElevenLabs, Google Cloud hang, HeyGen, Kie AI, és az AI szöveg lánc (kvóta esetén nincs 15 és 60 másodperces kör).
- **Ellenőrizve:** `npm test` 783 jó, 0 hiba; `npm run check` 0 hiba; `cargo test` 53 jó; böngészős mock `?quota429=1`: a mondat 2 másodpercen belül, a Write script közben fut.
- **Következő lépés:** Zoltán vagy bekapcsolja a számlázást a Gemini kulcson, vagy a Brand colours (ingyenes) modellt használja. Utána a 3. tétel: Night shift a jóváhagyott forgatókönyv kapuval.

## Now (2026-12-07, a következő lépés mindig látszik, DECISIONS 203 és 204, Phase 11 2. tétel kész)

- **Today's video:** a lecke és a playlist ("Lesson 1 of 11, playlist GoHighLevel basics"), a cím, "Next step: write the script of lesson 1." és egy gomb, ami a videót rögtön a jó fülön nyitja. Alatta egy link: hány másik videónak van még lépése. Ha nincs semmi tervezve: "Nothing planned", a fő gomb a Planner (vagy a Keyword Research, ha még nincs kutatás), a link a "Make a single video now" részt nyitja. Az ad hoc videó ugyanolyan könnyű, mint eddig.
- **Útmutató a Playlist oldalak tetején** (Keyword Research, Playlist Planner, Create Playlist File): 1 Find what people search, 2 Plan the playlist, 3 Videos ready, 4 Make today's video; a mostani kiemelve ("you are here"), a kész lépés szóval: "done". Ez felülírja a DECISIONS 176 egy sorát (DECISIONS 204).
- **Minden oldal végén egy fő gomb, és megmondja, hova került az eredmény:** Keyword Research után "120 keywords saved for ... Next: plan a playlist from them"; a Planner és a Create Playlist File után "22 videos are ready under ONE Video, in 2 playlists. Next: write the script of lesson 1, playlist ...", a gomb az 1. leckét a Script fülön nyitja.
- **Keyword Research kezdőknek:** összecsukható magyarázat (mi a seed, honnan jó a seed, hány kell, mennyi vidIQ kredit, mit jelent a Monthly searches, a Competition és a Score), "Use the seeds of my Traffic Card" gomb, és a gomb fölött a várható kredit.
- **Playlist áttekintés a ONE Video oldalon:** playlistenként a leckék száma, mennyi renderelt és feltöltött, a következő lecke és lépés; egy playlistet kiválasztva minden lecke szóval mondja az állapotát (prepared, script written, script approved, rendered, uploaded), a következő meg van jelölve.
- **"Script approved" állapot:** külön mező a `project.json`-ban (`scriptApproved`), csak a Script fül Approve gombja állítja be, új vagy átírt forgatókönyv törli. A Night shift kapu (3. tétel) erre fog épülni, az most nem készült el.
- **Hol van a logika:** `app/src/lib/nextStep.ts` (tesztek: `scripts/app/nextStep.test.mjs`), új runner parancs: `playlist-guide` (teszt: `runner/next-step.test.mjs`). Ellenőrizve a böngészős mockban: ZG C2C (`?zg=1`), friss Identity, ad hoc videó. `npm test` 774 jó, 0 hiba (776 teszt, 2 kihagyva); `npm run check` 0 hiba; `cargo test` 52 jó.
- **Javítás az első éles próba után (DECISIONS 205):** a ZG C2C-ben van egy régebbi playlist is (The YouTube Evergreen Flywheel, októberből, 2 renderelt, fel nem pipált videó), és a Today emiatt azt kérte feltölteni. Most a legutóbb készült vagy legutóbb munkált playlist jön előbb (napra kerekítve), így a Today a GoHighLevel 1. leckéjének forgatókönyvét kéri. A "beragadt" forgatókönyv nem hiba volt: a Jobs panelen a második Stop a forgatókönyvet állította le; a Write script újra megnyomva fut.
- **Következő lépés:** szünet. Zoltán minden nap kézzel gyárt a ZG C2C GoHighLevel playlistekből (Today, "Write the script of lesson 1"). Utána a 3. tétel: Night shift a jóváhagyott forgatókönyv kapuval.

## Now (2026-12-07, az új menü, DECISIONS 202, Phase 11 1. tétel kész)

- **A menü egy sorban, legfeljebb két szinten:** Identity választó, Today, Identity (lenyíló: Recipe, YouTube Channel, Voice and avatar, Footage, Manage Identity), Wizards (Design, Motion, Scenes), Playlist (Keyword Research, Playlist Planner, Create Playlist File), ONE Video, Publishing, Settings. A ONE Video, a Publishing és a Settings nem változott.
- **Today a Home helyén:** Today's video (hely maradt a 2. tétel egy sorának és egy gombjának), Latest videos, a Night shift kártya változatlanul, "Make a single video now" (az ad hoc videó), Week batch, és egy sor: "Edit a recording? Open RecCut." Recept nélküli Identity a Today-en "Set the recipe" kártyát lát, egy új Identity rögtön az Identity, Recipe oldalon nyílik.
- **Hova került a régi:** Home recept kártya to Identity, Recipe. Wizards, CTA to Identity, Recipe, Comment calls (összecsukva). Identity, Dictionary to Identity, Recipe, Dictionary (összecsukva). Audio Voice és AI Avatar to egy oldal, Voice and avatar. YouTube Brand Channel Wizard és a csatorna mezők to Identity, YouTube Channel. Thumbnail photos to Publishing, Thumbnail. A Direction választás kikerült a receptből, csak a RecCut "What did you record?" kérdése maradt.
- **Régi linkek:** egy táblázat (`OLD_PAGES`, `placeOf`, `app/src/lib/pages.ts`) visz minden régi oldal azonosítót az új helyére, teszttel. A 2. tétel következő gombjai is ezt használják.
- **Mellékjavítás:** a `channels.test.mjs` és a `recorded.test.mjs` a main-en is elbukott (egy érték import a `channels.ts`-ben), most átmegy. `npm test` 762 jó, 0 hiba; `npm run check` 0 hiba.
- **Következő lépés:** Phase 11, 2. tétel: Keyword Research to Playlist, a következő lépés mindig látszik (`reports/prompts/ITV-next-step-prompt.md`), külön sessionben.

## Now (2026-12-07, a sorrend, DECISIONS 201)

- **Előbb a mindennapi használat, utána új építés.** Sorrend: 1. a menü, Identity és Wizards (Phase 11, 1. tétel, prompt: `reports/prompts/ITV-menu-prompt.md`); 2. Keyword Research to Playlist, a következő lépés mindig látszik (2. tétel, prompt: `reports/prompts/ITV-next-step-prompt.md`). Utána Zoltán minden nap kézzel gyárt.
- **Később:** Night shift a jóváhagyási kapuval, felhős render (boat.dev vagy HeyGen, nem sürgős), az Identity célja, Instagram funkciók, lead magnetek, IG Profile Builder v2, több zenei hangulat. A promptok készen várnak a `reports/prompts/` mappában.
- **Minden session vége:** merge a main-be, push, PR nélkül.

## Now (2026-12-07, stratégia, DECISIONS 200, Phase 11)

- **Kutatás és jelentés:** `reports/IdeaToVideo stratégia és felhő render.md`, jegyzetek a `research_notes/IdeaToVideo stratégia és felhő render/` mappában (kód állapota, felhős render, YouTube AI szabályok, AdSense 90 nap, Instagram vagy YouTube).
- **Egy csatorna, egy cél:** minden Identity egyetlen célt szolgál (affiliate, ajánlat vagy lead magnet). Az AdSense később jön, ráadásként; a YPP küszöb 2027-02-01-től duplázódik. Az első affiliate kifizetés 2027-01-15-re ütemezve.
- **A következő lépés mindig látszik:** Keyword Research, Planner, playlist, Today's video vezesse a usert magától (Phase 11, 1. tétel, külön sessionben). Az ad hoc egyedi videó megmarad.
- **Menü (Zoltán iránya):** Identity a fő menü (Recipe, YouTube Channel, később Instagram Profile); Wizards marad Design, Motion, Scenes; a Home helyett Today. A recept nem kérdez irányt, a RecCutra legfeljebb egy sor mutat.
- **Night shift:** először csak Shortok, és csak jóváhagyott forgatókönyvvel. A hosszú GoHighLevel videókat Zoltán először kézzel csinálja végig.
- **Felhős render:** csak a render megy ki, a kulcsok maradnak. Railway nem (folyton futó worker kb. 320 USD/hó). Jelöltek: a HyperFrames hivatalos felhős útjai (HeyGen, Lambda, Cloud Run) és a boat.dev; egy mért próbarender dönt. A Tella nem renderel HyperFrames HTML-t.
- **ZG C2C állapota:** 2 GoHighLevel playlist, 11 és 11 videó, mind előkészítve (brief, seed, packaging), forgatókönyv, hang és MP4 még nincs. Mappa: `C:/Users/gdp/Documents/IdeaToVideo Projects/ZG C2C/_courses/`.
- **Instagram:** ugyanaz a 9:16-os mester Shortként és Trial Reelként; az Instagram Profile Builder lead magnet külön repóban készül (github.com/YogiZoli/IG-profile-builder).

## Now (2026-12-01, a recept kész, DECISIONS 199)

- **Free only mindenhol:** a Scenes fül szabály szerint tervez, AI képellenőrzés nincs.
- **Short 9:16:** az előnézet és a jelenetképek egészben, nem vágva 16:9-re.
- **Négy nyelv a receptben:** forrás, hang, felirat, képernyő; minden videó ezzel indul. A hang nyelvét a recept mentésekor ellenőrzi; saját írású nyelvnél (khmer, cirill, arab stb.) a forgatókönyv betűit is.
- **Azure kivéve.** A Gemini ingyen beszél khmerül.
- **OpenRouter ingyenes modellek:** a nap legjobb ingyenes modellje (DeepSeek, Qwen, Gemma...), foglaltnál a következő ingyenes, soha nem fizetős.

## Now (2026-11-19, a Gemini hang egy kérésben, DECISIONS 198)

- **A napi 10 ingyenes kérés most elég:** a Gemini hang eddig mondatonként külön kérést küldött, így az első Short elvitte a napi keretet. Most egy Short egyetlen kérés, egy 8 perces videó kb. 3. A mondatok helyét a hang szünetei adják.
- **Elfogyott napi keret:** az app azonnal megmondja, és hogy mikor próbálhatod újra; nem vár hiába 3 percet.
- **Khmer mondatvég:** a ។ eddig nem zárta a mondatot; most igen (és a hindi, kínai, arab mondatvég is). Valódi próba: két blokk, egy kérés, minden mondat a szünetnél.
- **Tesztek:** Node 755 zöld (2 élő kihagyva), audit 823 zöld 36 perc alatt, 0 USD.
- **DeepSeek:** nincs hangja és nincs ingyenes API-ja, ezért itt nem segít.

## Now (2026-11-19, ingyenes khmer hang, DECISIONS 197)

- **Khmer kártya nélkül:** az app alap hangja, a Gemini (`gemini-3.8-flash-tts`) beszél khmerül, és a Gemini ingyenes szintjén díjmentes, kártya nélkül. Élő teszt Zoltán kulcsával: két khmer mondat rendben. A nyelvtáblából kimaradt, ezért írt mindenhol figyelmeztetést; most benne van ("Khmer: Gemini (free), Azure, HeyGen (avatar video)"). A Voice fül szolgáltató listáján és a receptben is a Gemini (free) az első választás (eddig ki sem lehetett választani).
- **Tudnivaló:** az ingyenes szinten a Google felhasználhatja a szöveget. A khmer felirat "szavai" hosszú darabok, mert a khmer írás nem tesz szóközt a szavak közé.
- **Azure és Google Cloud:** mindkettő kártyát kér, Zoltán nem kéri őket. A kód marad, kulcs nélkül nem fut.
- **Tesztek:** Node 750 zöld (2 élő kihagyva), audit 823 zöld 35 perc alatt, 0 USD, UI check 0 hiba.

## Now (2026-11-19, javítási terv 5-9, Google Cloud és Azure hang, DECISIONS 191-195)

- **5. Az ingyenes terv szép lett.** A Scenes fül "Simple plan without AI" gombja és az elakadt AI helyett jövő terv most a stílus saját sablonjait használja szabály alapján: figurák, tárgyak, számok, lépések. Soha nincs félbevágott mondat a képen. Felirat a kimondott szó kiemelésével, Motion Framesben lassan úszó háttér.
- **Az időkorlát a tiéd:** Settings, AI: 90 mp, 3 perc (alap), 5 perc vagy "No limit". Az AI-s sablonos terv (ez akadt el tegnap) most ugyanígy viselkedik.
- **6. Free only** a receptben és minden videó indításánál: nincs AI jelenetterv, AI képellenőrzés, HeyGen; a Preview fül megmondja, mi maradt ki.
- **7. Kész szöveg beillesztése:** a Script fül a beillesztő mezővel nyílik, a fő gomb "Approve and continue"; a "Write it myself" nincs a More alatt.
- **8. Hang szolgáltató videónként** a Voice fülön: Google Cloud (alap), Azure, ElevenLabs, ingyenes helyi. A kulcsok: Settings, Connections. Google: kell hozzá számlázás a Cloud projekten (kártya), a Standard hangok havi 4 millió karakterig ingyenesek; khmerül nem tud. Azure: kulcs "régió:kulcs" alakban, pl. southeastasia:abc123; havi 500 000 karakter ingyen; khmerül tud (Piseth, Sreymom); a kereskedelmi jog az ingyenes szinten vitatott.
- **9. Nyelvlista:** 27 nyelv, mindegyik mellett, melyik hang beszéli ("Khmer: Azure, HeyGen (avatar video)"). Csak olyan nyelv van benne, amelynek betűit az app ki tudja rajzolni.
- **A képernyő szövege más nyelven, mint a hang:** a jelenetterv után az AI lefordítja a szövegeket; a tárgyak nevei, számok, kulcsszavak maradnak.
- **Javított hiba:** a khmer magánhangzójelek eltűntek a jelenetek szövegéből, most megmaradnak.
- **Javított hiba (DECISIONS 196):** a ONE Video listából indított videó nem kapta meg az Identity receptjét, ezért lett a Short receptből 16:9, alap stílus, félbevágott szöveg. Most minden úton bekerül a recept. A már elkészült videó nem változik: indítsd újra.
- **Tesztek:** Node 747 zöld (2 élő kihagyva), audit 823 zöld 39 perc alatt, 0 USD, UI check 0 hiba, Rust 52 zöld. Valódi renderek: Stick World Short és khmer feliratos Short (42 lépés), ingyenes terv hosszú videóként Motion Frames és Night Case File (31 lépés), mind zöld. A Google és az Azure hang tesztje hamis szolgáltatóval fut; valódi kulccsal nem próbáltam, mert nincs kulcs.
- **Nem kész:** HeyGen hang kimentése (most nem kérted), Narakeet (most nem), OpenArt (nincs nyilvános API-ja). Ikonok a Motion Frames saját sablonjaiban.

## Now (2026-11-18, javítási terv 1-4, DECISIONS 187-190, Phase 10 a BUILD_PLAN-ben)

A terv: `docs/FIX_PLAN_2026-11-19.md`. Az 1-4. pont kész, az 5-9. jön (BUILD_PLAN, Phase 10).

- **1. Identity.** A felső sor: logó, a teljes menü, jobbra az Identity választó és a munkák állapota. A választó legfeljebb 220 px, a hosszú név három ponttal végződik, teljes egészében a buborékban és a lenyíló listában. Átnevezés bármikor, futó munka közben is: csak a megjelenő név változik, a mappa és az azonosító soha (a sárga "keeps its name" sáv eltűnt). Egy új Identity egyetlen ablakban: a választó listájának alján és Identity, Manage Identity: New Identity. Név, nyelv, Üres vagy egy másik beállításainak másolata; Create átvált rá, és megnyitja a receptjét a Home-on.
- **2. Shorts 9:16.** A receptben és minden videó indító képernyőjén: Format (Long form 16:9 vagy Short 9:16), Short hossza 15, 30, 45, 60, 90 mp. Mind a hat stílus saját 9:16 elrendezést kap (saját kód, `runner/shorts/`): mondatonként egy képernyő, nagy szöveg, ikon, a stílus alakja (Stick Worldben a pálcikaember integet, sétál, ugrik), lassú kamera, felirat középen, az alsó 20 és a jobb 12 százalék üres. Avatar 9:16-ban rendelve, 1:1-ben rátéve. Publishing: egy cím, rövid leírás, hashtagek.
- **3. Khmer és három nyelv.** A Script fülön új Languages rész: a hang, a felirat, a képernyő szövege és a forgatókönyv nyelve külön állítható; ami eltér, mondatonként fordítást kap (AI-val vagy kézzel, beillesztve), jóváhagyás után. Khmer minden nyelvlistában, Noto Sans Khmer (OFL) a csomagban. **A tény (HeyGen saját listája, 2026-11-18):** khmerül egyik ElevenLabs modell sem beszél, és a HeyGen hangszintézise sem; a HeyGen csak avatar videóban, a Fish és Mockingbird motorral. Az app most már nem küld khmer szöveget olyan hangnak, amelyik nem tudja, és megmondja, ki tudja.
- **4. Elakadt AI.** A jelenetterv legfeljebb 90 mp-et vár, aztán egyszer a következő mentett kulcs, aztán a szabály alapú terv, megjegyzéssel a Preview fülön. Stop pár másodpercen belül leállít és felszabadítja a sort. Az "Autopilot stopped" sáv eltűnik, amint kézzel továbbmész.
- **Tesztek:** Node 739 zöld (2 élő kihagyva), `npm run audit:quick` 823 ellenőrzés zöld 38 perc alatt, 0 USD, UI check 0 hiba, Rust 52 zöld. Új: `runner/fix-plan-1119.test.mjs` (19), a felső sor 60 karakteres névvel valódi böngészőben (`scripts/ui-mock/topbar.test.mjs`), Stop elakadt AI munkán (Rust), és `scripts/phase2/shorts-e2e.mjs`: mind a hat stílus valódi 9:16 renderrel és egy khmer feliratos Short, 132 lépés zöld, 1080x1920, a khmer betűk helyesen formázva.
- **Telepítő:** helyben építve és telepítve. Nem kattintottam végig a telepített ablakban.
- **Nem kész, nyitott:** a képernyő szövege más nyelven, mint a hang (a beállítás mentődik, de a jelenetek szavai még a hang mondataiból jönnek); khmer narráció HeyGen avatar videó hangjából (nincs megépítve). Az 5-9. pont.

## Now (2026-11-10, RecCut megbízhatóság, DECISIONS 186)

- **Javított hibák:** a buborék kijelölés első kockája nem jelent meg RecCutban (a mappa nem volt engedélyezve, és az előnézetek rossz mappára mutattak); a felvétel vágása előtt nem volt lemezhely ellenőrzés; sérült felvételnél az ffmpeg szövege jött; az újra kijelölt buborék után a régi jóváhagyott preview maradt; a buborék ára a vágás előtt hibát dobott; a diagnosztikai zipből hiányzott a közös napló.
- **Új, mindkét appban:** a felső sorban mindig ott áll, fut-e valami és lecsukható-e a gép; alvás után egy mondat, mi a teendő (`computer_slept` a naplóban); "Go on from where it stopped" gomb, ha egy videó megállt.
- **Tesztek:** Node 719 zöld (2 élő kihagyva), `npm run audit:quick` 823 ellenőrzés zöld 40 perc alatt, 0 USD, benne minden felvételes preset offline a PDT exportig, kevés lemezhely, Stop és bezárás közben. UI check és Rust: lásd a commit után.
- **Repó:** a teljes kód a github.com/YogiZoli/RecCut repóba is felkerült; `reccut/` alatt README, INSTALL (Windows és MacBook), STATUS, DECISIONS.
- **Nem próbáltam:** valódi lecsukás munka közben a telepített appban, Mac build.

## Now (2026-11-10, RecCut, DECISIONS 185)

- **Az ITV Editor neve RecCut.** Saját ikon: fehér olló, ami filmszalagot vág, meleg korall háttéren, betű nélkül; a tálcán első ránézésre más, mint az IdeaToVideo sötétkék ikonja. Új azonosító (`app.reccut.desktop`), a régi ITV Editor telepítés eltávolítva; beállítása nem volt külön, minden az IdeaToVideo mappájából jön.
- **Claude skillek a Downloads-ból**, csak ami megéri: `canvas`, `nextphase-screenshare`, `nextphase-persa-shorts` telepítve a `C:/Users/gdp/.claude/skills` alá. Kimaradt: `persa-short-editing` (a NextPhase régebbi másolata), `faceless-videos` (az IdeaToVideo ezt tudja), `carousel` (Instagram kép), `niche-content-engine` (helyi cégek short ötletei). `editor-v2` vagy `editor-v3` egyik zipben sincs. A skillek Claude-ban futnak, az appokba nem kerül belőlük semmi.



- **Kész: a felvétel szerkesztése külön app, ITV Editor.** Ugyanaz a repó, ugyanaz a Svelte forrás, Rust core és runner, két kiadás. Saját ablak, menü, NSIS telepítő (`tauri.editor.conf.json`, `VITE_ITV_APP=editor`). Az IdeaToVideo beállításait, Identity mappáját, kulcsait és modelljeit olvassa, semmit nem kell kétszer beállítani; csak az `editor.json` a sajátja.
- **Editor menü:** Home (Today's recording, Latest videos, A new recording), Identity (váltó, Footage, Thumbnail photos), Publishing (Thumbnail, PDT Connection), Settings (Connections, Health check, Backup, Import & Export, Legal).
- **What did you record?** hat választás a kért sorrendben. Új: egy fájl, amiben már benne a buborék: az első kockán kijelölöd (bal alsó sarok előre kijelölve), az app kiemeli és rögzíti, így a zoom soha nem vágja az arcot. Kihagyva: nincs zoom, és egy mondat megmondja, miért. Új: AI avatar buborék (alapból ki): HeyGen `avatar_iii`, az ár a gombon, jóváhagyás előtt semmi nem költődik, hibánál Screen only egy megjegyzéssel; vagy kész HeyGen klip (a CTA klipek közül is); vagy API nélkül: a vágott hang kimentése, külső lip sync, visszahozás ("Own generation, outside tool" a licenc listában). Saját Footage mint B-roll: videónként, alapból ki.
- **IdeaToVideo:** a Video Recording Editing menü és oldala eltűnt; Home-on egy sor: "To edit a recording, open ITV Editor." A Footage maradt. Mindkét app csak a saját videóit listázza. A Night shift felvételt soha nem vesz fel.
- **Régi felvételek:** az `input.json` `recorded-input/1` olvasva `/2` lesz (`migratedFrom` jelöli), a fájl a lemezen változatlan; az Editorban nyílnak, a régi zoom és kamera buborék marad.
- **A /edit skillek:** `edit`: nincs licenc, README vagy feltétel, a SKILL.md elolvasva, új ötletet nem kellett átvenni (a vágás, töltelékszó, ismételt felvétel, zoom már megvolt). `edit-v1`, `edit-v2`: nincs ilyen mappa; `editor-v1` van, saját licenc nélkül (csak a fontok OFL licence), nem nyitottam meg tovább, a dokumentumfilm stílus nem ennek a résznek a dolga. A tisztatéri kivétel a CLAUDE.md-ben és a BUILD_PLAN.md-ben pontosan erre a három skillre szól.
- **Tesztek:** Node 715 zöld (2 élő teszt kihagyva), 10 új a buborékra (`runner/recorded-bubble.test.mjs`: kiemelés és rögzítés, fizetős kapu és visszaesés, régi projekt), 2 új a menükre. UI check 0 hiba. Rust 51 zöld (1 új). Recorded e2e valódi renderrel: talking head 42, screen recording 44, egy fájl kijelölt buborékkal 44 lépés, mind zöld. Mindkét ablak kattintva a `scripts/ui-mock`-ban, konzol hiba nincs.
- **Telepítők:** `C:/Users/gdp/projects/IdeaToVideo/app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe` és `C:/Users/gdp/projects/IdeaToVideo/app/src-tauri/target/release/bundle/nsis/ITV Editor_0.1.0_x64-setup.exe`, helyben építve, telepítve, megnyitva.
- **Nem próbáltam:** valódi HeyGen avatar buborékot (pénzbe kerül), valódi külső lip sync klipet, egy valódi Loom fájlt, kattintást a telepített ablakokban.
- **Nyitott neked:** próbáld ki az Editort egy saját felvétellel; döntsd el, kell-e saját ikon az Editornak (most ugyanaz).

## Now (2026-11-07, the wizard's searches and vidIQ, DECISIONS 183)

- **vidIQ works again everywhere.** vidIQ now answers keyword research in Markdown tables; the app only read JSON, so every search said "no keyword data". Fixed in `runner/providers/research/vidiq.mjs` (`readToolResult`), for Keyword ideas, Playlist Keyword Research and the wizard. The country goes as a 2 letter code ("United States" is US).
- **Searches question:** any number of lines, at most 20 used, said on screen. All kept: draft, Traffic Card, Planner seeds (first). AI suggests up to 10.
- **Keywords screen:** one vidIQ research call per typed search, plus matching terms and questions for the topic, rising as an extra tick. Each keyword once, ranked by monthly searches times (100 minus competition), a tick on each row. The dialog shows the calls and credits; the result shows credits used and left.
- **Kit:** a new Channel keywords text with Copy, comma separated, at most 500 characters, for YouTube Studio Basic info Keywords.
- **Pace:** "several times a week" and "every day" added.
- Tests: Node 703 green (10 new in `runner/wizard-keywords.test.mjs`), UI check 0 errors, Rust 50 of 50. The Keywords and kit screens clicked in `scripts/ui-mock`, no console error. Merged into `main` from `wizard-keywords` and pushed, no PR, no GitHub Actions run. Card format unchanged (version 1).
- **Installer:** built here 2026-11-07 15:26, installed over the old app, the app opened. No screen clicked in the installed window.
- **Not tried:** a real vidIQ deep research inside the app (the Markdown answer was checked against the live vidIQ server through Claude's connector, 5 credits, and is recorded as a fixture).

## Now (2026-11-05, Night shift, DECISIONS 182)

**On Home, under Week batch: pick videos, press Start, in the morning they are ready to watch.** One at a time, to the finished MP4, with the app open and the computer on power. Its own ElevenLabs voice may cost credits (he approved); HeyGen and paid clips never run; nothing is published. The morning list is on the same card. Also fixed: a recording with a typed title stopped with a "damaged project" error in the 17:37 and 18:40 installers (DECISIONS 177's mark was not in the schema); the channel e2e caught it. **Not tried:** a real night with a real AI and ElevenLabs; the shift clicked in the installed window; going on after a real restart (the logic has a test, it was not clicked).

## Earlier (2026-11-05, simpler Identity, DECISIONS 179)

- **The dropdown** before Home only lists and switches the Identities. **Home** has no Identity section. **Manage Identity:** Name, Add Identity, Duplicate, Export and import with real buttons, Delete.
- **His list for later** is in `docs/BUILD_PLAN.md`, "Later": inbox, morning list across Identities, documentary preset. Nothing built.
- **The clean room rule** on outside material is lifted for the future documentary preset only (DECISIONS 179). Open: whether wider.
- Tests: Node 687 of 689 (2 live tests skipped, none red), UI check 0 errors, Rust not touched, 50 of 50 earlier today. Screens clicked in `scripts/ui-mock`, no console error: the dropdown, Home, Add Identity on Manage Identity. Local installer built 2026-11-05 18:17 and installed over the old app, the app was opened; no screen clicked in the installed window. Old build outputs removed, only the newest installer kept. Merged into `main` from `ui-identity-simplify` and pushed, no PR, no GitHub Actions run.
- **Scene Timing** is the Shot map's new name on screen (DECISIONS 180). Merged, pushed and installed.
- **Installers (2026-11-05, build `c13d047`):** Windows built here 18:40, installed, the app opened. macOS on GitHub Actions, by hand, because Zoltan asked for it now: `gh workflow run build -f platforms=macos`, about 15 minutes, its tests and smoke test green (the app starts and stays up 15 s on the runner). Unsigned, Apple Silicon, in `C:/Users/gdp/ITV-sandbox/share/`. **Nobody has run it on a real Mac,** so Phase 9 stays todo. The push rule is unchanged: a push still starts nothing.
- **Open for Zoltan:** a name for the Identity called New Identity, or delete it; a credit limit per night.

## Earlier (2026-11-05, Playlist and Connections after his answer, DECISIONS 176)

- **Playlist:** no numbers, no buttons between its pages. Keyword Research, Playlist Planner, Create Playlist File. The Planner is one section.
- **Connections:** AI Apps, AI Services, Which AI for which job, Remove all keys. The Publishing link is gone.
- **ONE Video stays after Home**, he confirmed it.
- **Recordings (DECISIONS 177):** Talking Head asks only for the camera file. A typed working title stays, the AI only names a video with none.
- Tests: Node 687 of 689 (2 live tests skipped, none red), UI check 0 errors, Rust not touched since its 50 of 50. Screens clicked in `scripts/ui-mock`, no console error. Local installer built 2026-11-05 17:37 and installed over the old app, the app was opened; no screen clicked in the installed window. Old build outputs removed, only the newest installer kept. Merged into `main` from `ui-playlist-connections` and pushed, no PR, no GitHub Actions run.
- **Run setup for this part again** is back on Keyword Research (DECISIONS 178).

## Earlier (2026-11-05, Zoltan's second walk through the app, DECISIONS 175)

**Done in one change. Phase 9, the macOS build, is still next, and it needs a Mac.**

- **Top menu on one row:** Home, ONE Video, Identity, Wizards, Playlist, Publishing, Video Recording Editing (on three short lines), Settings. Measured at 900, 1100, 1181 and 1280 px wide in `scripts/ui-mock`: no overflow. **His call:** his list did not place ONE Video; Claude put it after Home (one line in `pages.ts`).
- **Home:** Today's video, Latest videos, Identity, The recipe, A new video, Week batch. The Channels board is gone. What a video needs moved to Settings, Health check.
- **The recipe:** always open, six tiles with a few plain words each, a primary Change the recipe.
- **"New Identity" twice:** one was a real Identity with that name, `identities/new-identity`. Not deleted, it is his. The button now says Add Identity.
- **Video Recording Editing:** only Your recording, with one small line for the kind of recording, which decides what files it asks for.
- **Playlist:** Keyword Research first, Playlist Planner second. The result stays in `<identity>/keyword-research.json`, and that is how the Planner knows it.
- **Identity, Thumbnail is gone:** the same photos are on Publishing, Thumbnail.
- **Import & Export:** two new lists, everything that can come in and go out (`lib/transferList.ts`).
- Tests: Node 686 of 688 (2 live tests skipped, none red), Rust 50, UI check 0 errors. Screens clicked in `scripts/ui-mock`, no console error: the menu, Home, the recording page and Change the kind, Keyword Research to the Planner with a stand-in vidIQ answer, the Health check, Import & Export. `npm run audit:quick` was not run: this change touches no video stage.
- Local installer built 2026-11-05 16:34 and installed over the old app: `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe` (110 MiB). The installed copy has the new runner code. The app was opened. **No screen was clicked in the installed window** (screen access was declined this session).
- Housekeeping: old build outputs removed, only the newest installer kept, so the next build compiles Rust from scratch (about 15 minutes).
- Merged into `main` from branch `ui-walkthrough-home-menu` and pushed. No PR, no GitHub Actions run.

**Not tried:** a real vidIQ search from the new page, a real AI plan from the kept keywords.

**Open for Zoltan:** whether a real Identity named New Identity should stay. His wish list (blind spots) is answered in the chat of 2026-11-05, nothing of it is built.

**Next:** Zoltan tries the new menu on the installer. Then Phase 9 in a new chat, on a Mac.

## Earlier (2026-11-04, YouTube Brand Channel Wizard, DECISIONS 174)

**The wizard is in the app: Wizards, first page. Phase 9, the macOS build, is still next, and it needs a Mac.**

- **What it does:** the lead magnet's 13 questions, one per screen, for the active Identity. "Write it with AI" on the text answers. Optional vidIQ keywords, asked first. A kit with Copy: name and handle ideas, tagline, channel description, about text, links, banner and logo image prompts, the checklist. Preview and Save: the Identity's fields you tick, and the same Evergreen Traffic Card as the Import, so the Playlist Planner reads it with no change. Download as .md. It never touches YouTube and makes no picture.
- **With no AI** it works by hand and says so in one sentence.
- **Links:** Identity, YouTube Channel & Audience links to it.
- **Your call (DECISIONS 174):** whether the first name idea should be offered as the Identity's name (now: no); whether question 3 should keep the word "course".
- Tests: Node 683 of 685 (2 live tests skipped, none red), 15 new in `runner/channel-wizard.test.mjs`, Rust 50, UI check 0 errors. Screens clicked in `scripts/ui-mock`, no console error: the whole way with an AI stand-in, no AI key (`?noai=1`), the vidIQ search, Stop, Save, coming back to the answers, the link from Identity.

- Local installer built 2026-11-04 22:26 and installed over the old app: `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe` (110 MiB). The installed copy's own node and runner did state, draft, kit, save and download on a throwaway folder with a space and an accent, and the card was read back (`traffic-card-load`, `planner-start`). The app was opened, its silent Health check logged 0 problems. Clicked in the installed window, on the Identity test explainer: Wizards, the wizard opens, the kit screen, one Copy (the clipboard really had the text), Close. Nothing was typed or saved there.
- Housekeeping: old build outputs removed, only the newest installer kept, so the next build compiles Rust from scratch (about 10 to 15 minutes).
- Merged into `main` from branch `channel-wizard` and pushed. No PR, no GitHub Actions run.

**Not tried:** a real AI on the wizard's prompts. Every AI answer so far was a stand-in, so how good the texts are, and whether a real model keeps to the channel's language and invents nothing, nobody has seen. A real vidIQ search from the wizard. A whole run with typed answers and Save in the installed window (that ran in `scripts/ui-mock` and through the installed runner's commands, separately). `npm run audit:quick` was not run: this change touches no video stage.

**Next:** Zoltan runs the wizard once on the installer with his AI key, on a real or test Identity, and reads the texts. Then Phase 9 in a new chat, on a Mac.

## Earlier (2026-11-04, new menu and video steps, DECISIONS 168 to 173)

**Zoltan walked through the app and asked for a new order. Done, in one change. Phase 9, the macOS build, is still next, and it needs a Mac.**

- **Top menu:** Home, Videos, Video Recording Editing, Playlist, Publishing, Wizards, Identity, Settings. The Advanced checkbox is gone, everything is always there.
- **Video Recording Editing:** a video from a recording starts here, with no script steps in sight. Home is only for a video from a script. Zoltan wants two apps in the end; until then it stays one menu (DECISIONS 172, 173).
- **Home:** Today's video on top, then the Identity and A new video. The recipe, the week batch and what a video needs are folded away.
- **Names:** Identity everywhere on screen instead of channel, Design instead of Brand for the look wizard.
- **Research pictures:** each fact has a Picture button: only CC0 and public domain pictures, the rest is refused by the app, so no credit is owed.
- **Unsplash:** kept, but off unless turned on after its warning, older saved profiles too.
- **Write it with AI:** on Channel Profile too: from a few words, the channel's text, ready to paste into YouTube.
- **Playlist:** Playlist Planner (out of Wizards), Keyword Research (was Identity, Resources), Course or Playlist File (out of Import & Export).
- **Publishing:** Thumbnail, for any video at any time, before the video too. PDT Connection, with the Video Publishing Card's Send and Save.
- **A script video's steps, the same for every video:** Research, Script, Voice and music, Scenes, Shot map, Avatar, Preview, Your video. Research never blocks and one click skips it. The vidIQ keyword ideas moved to the Research tab. The Thumbnail tab is gone.
- **Identity:** Audio Voice, AI Avatar, Thumbnail (the profile photos) instead of Voice & Avatar. Footage has sub links.
- **Settings:** Health check first, Legal (was General) last, Account Plan (was Plan). Connections has sub links. Back up now moved to Backup.
- **Import & Export:** one "Your look" row with one Import for both kinds of file, instead of Brand Identity Card and tokens.css. "Extra scene designs" instead of Scene pack. HeyGen import moved to Wizards, CTA.
- **Wizards:** a small moving picture for every choice of Motion and Scenes (`wizard/Demo.svelte`), one picture of what each wizard is about on all four (`wizard/WizardMap.svelte`). They illustrate the idea; the real look is still the Motion wizard's sample video.

- Local installer built 2026-11-04 12:13 and installed over the old app: `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe` (110 MiB). The app was opened, its silent Health check logged 0 problems. No screen was clicked in the installed window.
- Housekeeping: old build outputs removed, only the newest installer kept, so the next build compiles Rust from scratch (about 15 minutes).

**The three CTA clips were not lost:** they belong to the Identity ZG C2C, and the app was on Test Stick man. Files: `C:/Users/gdp/Videos/CTA-segments/`.

**Your call (DECISIONS 171):** the photos are on both Identity, Thumbnail and Publishing, Thumbnail: keep both? The PDT's own "make it" button next to Copy is in the publishing-dreamteam repo, a separate task.
**Not tried yet:** the screens were clicked in `scripts/ui-mock` (no console error), not in the installed window. A real AI, vidIQ or Gemini call from the moved places: none was made, nothing was spent. A real picture search from the Research tab, with the real sources. A Shot map on a real long catalog video (the e2e one is 21 s). An older video opened in the new tabs.

- Tests: Node 668 of 670 (2 live tests skipped, none red), `npm run audit:quick` 823 of 823 in 36 minutes, 0 USD, `scripts/phase2/e2e.mjs` 59/59 with real renders (new: a Shot map on a catalog plan, a thumbnail before the video), channel e2e 56/56, Rust 50, UI check 0 errors. The audit ran before the last two commits (the Edit menu, Home, the names, the Research pictures, the Unsplash switch); Node 668 of 670, the UI check and both e2e runs were repeated after them. One timing test (`stallGuard`, 15 ms sleeps) was red in two busy full runs and green alone: the test's fault, not the code's, its margins are now wide.
- Merged into `main` from branches `ui-menu-reorganize` and `ui-home-and-pictures` and pushed. No PR, no GitHub Actions run (`build.yml` runs only on a PR or by hand).

**Next:** Zoltan tries the new menu on the installer. Then Phase 9 in a new chat, on a Mac.

## Earlier (2026-11-03, reliability audit, DECISIONS 164 to 167)

**The audit is done: `docs/AUDIT_REPORT.md` has what was found, fixed and left open. Phase 9, the macOS build, is still next, and it needs a Mac.**

- **Nothing stops a video for lack of a service any more.** AI text: the configured model, any other saved key, then offline mode, where you write or paste the script and the rest runs on this computer. Paid services that fail or have no budget are skipped, a free one is used, and the Preview tab has a new box "What this video did differently".
- **New: Health check** (Settings, Health check, and silently at startup): keys, models, ffmpeg, engine, fonts, disk, internet. Each OK, or what to fix.
- **Errors:** one plain sentence, with Copy details; everything else in `<app data>/logs/errors.log`.
- **Stop:** every job in the top bar's Jobs list has one. **Freezes:** 23 slow Tauri commands left the window's thread.
- **Decided by Zoltan:** no AI no longer stops Night Case File, the card says `unchecked` instead (DECISIONS 165, which changes 160). **Your call:** the licence table in `docs/BUILD_PLAN.md` still waits for you (GPL FFmpeg, GSAP, libvips); fonts and the brand title are closed there.
- **The hole in offline mode:** a channel not in English has no free voice, so without ElevenLabs it stops at the voice with a sentence.
- Tests: `npm run audit`, new, one command, 0 USD, real network blocked: 916 of 916 checks, 13 real renders, 51 minutes, in folders with spaces and Hungarian accents. Node 661 of 663 (2 live tests skipped, the old red `traffic-card.test.mjs` was the test's own fault and is fixed), Rust 50, UI check 0 errors.
- Merged into `main` from branch `reliability-audit` and pushed. No PR, no GitHub Actions run (`build.yml` runs only on a PR or by hand).
- `CLAUDE.md` is new in the repo root: what ITV is, the folder map, every rule, how to build.
- Local installer built 2026-11-03 19:57 and installed over the old app:
  `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe` (110 MiB). The installed copy's own node, runner and engine, with no key: the Health check, a draft by hand, the free voice standing in for ElevenLabs with its note, a real render (17.6 s of video in 41 s) and the card. The app was opened, its silent Health check logged 0 problems. No screen was clicked in the installed window.
- Housekeeping: old build outputs removed, only the newest installer kept, so the next build compiles Rust from scratch (about 15 minutes).

**Not tried yet:** no real AI, ElevenLabs, HeyGen, Kie AI or Pixabay answered in the audit, only mocks of their failures. The stages ran through the runner's commands in the app's order, not by clicking; the new fallbacks inside `ProjectView.svelte` are type-checked, not clicked. A really full disk. A Mac.

**Next:** Zoltan tries the installer with no key and with a wrong key on one channel (one pasted script, one topic). Then Phase 9 in a new chat, on a Mac.

## Earlier (2026-11-03, Soft Clay Chronicle, DECISIONS 161 to 163)

**Phase 8 of `docs/BUILD_PLAN.md` is done. Phase 9, the macOS build, is next, and it needs a Mac.**

- **Where to find it:** a channel's recipe, Style: Soft Clay Chronicle. Choosing it turns B-roll off, research on and the music warm; all three switches stay.
- **What it makes:** warm history documentaries in matte clay. Rounded faceless figures told apart by what they wear, things with a faint fingerprint texture, one warm lamp over
  a table with a real old map on paper, a soft glow on the thing the story is about. 15 scene templates, 42 things drawn by code, three.js. Nothing is downloaded when a video is
  made and nothing is paid. Its own colors and the OFL fonts Playfair Display and Source Serif 4.
- **The small date label:** the last date the voice has said, in the top left corner. It stands still across cuts. The build fills it, so the AI is never asked and it cannot say a date the voice did not.
- **Your call, Claude chose (DECISIONS 161 and 162):**
  - No percent template, the 15 places went to history's needs (year, journey, map, two people talking, the thing on a cloth). A percentage stands in the words.
  - Research is on by default here, but can be turned off. Unlike Night Case File, this style does not promise a fact-check.
- **The AI only fills templates.** A dead AI still gets a varied plan, though a line cut by rule can read oddly ("Most people in the town never", "a rich king built").
- **Speed:** 62 s of video renders in about 140 s (draft quality), 27 MB.
- **Also fixed, every preset:** a year is no longer read as a plain number ("In 1761" could become a giant 1,761).
- Tests: Node 637 of 640 (the one red is `traffic-card.test.mjs`, red on main before; 2 live tests skipped), UI check 0 errors, new `scripts/phase2/clay-e2e.mjs` 51/51 with the real free voice and
  real renders, 3D Explainer's e2e 21/21 (its shared code changed; its picture looks the same on a contact sheet) and Motion Frames' channel e2e 56/56. Rust not touched, not run again.
- Merged into `main` from branch `preset-soft-clay` and pushed. No PR, no GitHub Actions run (`build.yml` runs only on a PR or by hand).
- Local installer built 2026-11-03 16:46 and installed over the old app:
  `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe` (110 MiB). The installed copy's own node, runner and engine offered the style and rendered a real
  Soft Clay video (41/41 steps, 62 s of video in 136 s). The app was opened. The style list was not clicked in the installed window (screen access was declined this session).
- Samples: `C:/Users/gdp/Videos/IdeaToVideo-mintak/2026-11-03_soft-clay_minden-sablon.mp4` (every template once) and
  `2026-11-03_soft-clay_szabaly-alapjan.mp4` (planned by rule, no AI). Draft quality. The story in them is invented, as a test.
- Housekeeping: old build outputs removed, only the newest installer kept, so the next build compiles Rust from scratch (about 15 minutes).

**Not tried yet:** a real AI on the plan, the brief and the script (rule and a pasted script only), so Google Search grounding has still not run against the real service; Hungarian on
this preset (only finding things and dates is tested); a video over 63 s; nobody has listened to the warm music under this picture.

**Next:** Phase 9 (macOS build) in a new chat, on a Mac with Claude Code, no CI. It cannot be done on this Windows computer. Zoltan's own tries are still open: one piece of history on
Soft Clay Chronicle, one true story on Night Case File, one explainer on Archive Collage, one what-if story on Stick World, one strange question on 3D Explainer, and Phase 3's
(one topic with research, one set of notes, one recording).

## Earlier (2026-11-03, Night Case File, DECISIONS 158 to 160)

**Phase 7 of `docs/BUILD_PLAN.md` is done. Phase 8, Soft Clay Chronicle, is next.**

- **Where to find it:** a channel's recipe, Style: Night Case File. Choosing it turns B-roll off and sets the dark music mood; both switches stay.
- **What it makes:** true story documentaries. Dark blue-black streets and rooms from simple shapes, faceless figures glowing amber, date and
  place stamps, an evidence board with one string, one thing under a lamp, dark maps with pins and routes. 15 scene templates, 22 things
  drawn by code. Nothing is downloaded when a video is made and nothing is paid. Its own colors and the OFL fonts Bebas Neue and IBM Plex Mono.
- **Never a weapon, blood or violence:** a sentence that says such a thing gets windows flashing in the dark and a dull sound made by code, and
  no word of it on screen (English and Hungarian list, `never` in the preset). The script writer is told not to describe it.
- **Your call, Claude chose (DECISIONS 159 and 160):**
  - The voice still says what the script says, and captions, if the channel has them, show those words. A pasted finished script stays as it is.
  - Research is always on for this style and cannot be turned off, so even a finished script needs your AI key on this style.
  - Nobody has listened to the flash's sound yet. It is measurably there (the low band up 4 dB). **Your ear decides the level.**
- **Fact-check:** the brief stops the run as in Phase 3, one click goes on. Sources and flagged claims go into the Publishing Card, never into
  the YouTube text. A video with no sources says `unchecked` on the card.
- **The AI only fills templates.** A dead AI still gets a varied plan, though a line cut by rule can read oddly ("A man walked / side door and went", "At 11:40 / P.M").
- **Speed:** 60 s of video renders in about 130 s (draft quality), 24 MB.
- **Also fixed, every preset:** "At 11:40" no longer makes a giant 11, and a date no longer makes a number. A time on screen keeps its colon.
- Tests: Node 615 of 618 (the one red is `traffic-card.test.mjs`, red on main before; 2 live tests skipped), UI check
  0 errors, new `scripts/phase2/nightfile-e2e.mjs` 65/65 with the real free voice and real renders, Motion Frames' channel e2e 56/56. Rust not touched, not run again.
- Merged into `main` from branch `preset-night-case-file` and pushed. No PR, no GitHub Actions run (`build.yml` runs only
  on a PR or by hand).
- Local installer built 2026-11-03 14:56 and installed over the old app:
  `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe` (110 MiB). The installed copy's own node,
  runner and engine rendered a real Night Case File video (13/13 steps, 23 s of video in 75 s). The app was opened and the style list clicked in the
  installed window: the style, its dark mood and the locked research box show. Cancelled, your recipes were not changed.
- Samples: `C:/Users/gdp/Videos/IdeaToVideo-mintak/2026-11-03_night-case-file_minden-sablon.mp4` (every template once) and
  `2026-11-03_night-case-file_szabaly-alapjan.mp4` (planned by rule, no AI). Draft quality. The story in them is invented, as a test.
- Housekeeping: old build outputs removed, only the newest installer kept, so the next build compiles Rust from scratch
  (about 15 minutes).

**Not tried yet:** a real AI on the plan, the brief and the script (rule, a pasted script and a stand-in brief only), so Google Search grounding
has still not run against the real service; Hungarian on this preset (only the forbidden words are tested); a video over 60 s.

**Next:** in a new chat, Phase 8 (Soft Clay Chronicle). `docs/BUILD_PLAN.md`, "What later phases reuse", says what to start from.
Zoltan's own tries are still open: one true story on Night Case File with research on, one explainer on Archive Collage, one what-if story on
Stick World, one strange question on 3D Explainer, and Phase 3's (one topic with research, one set of notes, one recording).

## Earlier (2026-11-03, Archive Collage, DECISIONS 155 to 157)

**Phase 6 of `docs/BUILD_PLAN.md` is done.**

- **Where to find it:** a channel's recipe, Style: Archive Collage. Choosing it turns B-roll off; the switch stays.
- **What it makes:** documentary collage explainers. Aged paper with a faint map, halftone cutouts with a rough light
  keyline and an offset accent stroke, torn strips of words, giant ticking numbers, underline swipes, a date stamp, map pins
  and route lines on real maps, and a rare frame that floods with the accent. 15 scene templates, 32 things drawn by code.
  Nothing is downloaded when a video is made and nothing is paid. Its own colors and the OFL fonts Archivo Black and Newsreader.
- **Maps:** Natural Earth (public domain) is bundled, 242 countries and 236 cities. Logged in every video's license file,
  never in a YouTube description. A sentence that names a place gets a pin, one that names two gets a route.
- **As the plan asks:** six layers at different depths in real parallax under one slow drift per scene, spring pop-ups with a
  slight overshoot, staggered entrances. The alert comes at most once per 16 scenes, only where the words say crisis or the like.
- **Your call, Claude chose:** the cutouts are drawn by code, not real photos put through dots (DECISIONS 155). The draft
  of 69 s is about 85 MB because of the print grain; say if that is too much.
- **The AI only fills templates and names things.** A dead AI still gets a varied video by rule.
- **Speed:** 69 s of video renders in about 160 to 230 s (draft quality), slower than Stick World.
- Tests: Node 590 of 593 (the one red is `traffic-card.test.mjs`, red on main before; 2 live tests skipped), UI check
  0 errors, new `scripts/phase2/collage-e2e.mjs` 51/51 with the real free voice and real renders, Motion Frames' channel e2e 56/56. Rust not touched, not run again.
- Merged into `main` from branch `preset-archive-collage` and pushed. No PR, no GitHub Actions run (`build.yml` runs only
  on a PR or by hand).
- Local installer built 2026-11-03 13:35 and installed over the old app:
  `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe` (110 MiB). The installed copy's own node,
  runner and engine rendered a real Archive Collage video (42/42 steps, 69 s of video in 150 s). The app was opened. The style
  list was not clicked in the installed window (screen access was declined this session); the installed runner does offer it.
- Samples: `C:/Users/gdp/Videos/IdeaToVideo-mintak/2026-11-03_archive-collage_minden-sablon.mp4` (every template once) and
  `2026-11-03_archive-collage_szabaly-alapjan.mp4` (planned by rule, no AI). Draft quality.
- Housekeeping: old build outputs removed, only the newest installer kept, so the next build compiles Rust from scratch
  (about 20 minutes).

**Not tried yet:** a real AI on the plan and on the script's places and years (rule and a pasted script only); Hungarian on
this preset (only the finding of places is tested); a video over 69 s.

**Next:** in a new chat, Phase 7 (Night Case File). `docs/BUILD_PLAN.md`, "What later phases reuse", says what to start
from. Zoltan's own tries are still open: one explainer on Archive Collage, one what-if story on Stick World, one strange
question on 3D Explainer, and Phase 3's (one topic with research, one set of notes, one recording).

## Earlier (2026-11-03, Stick World, DECISIONS 152 to 154)

**Phase 5 of `docs/BUILD_PLAN.md` is done.**

- **Where to find it:** a channel's recipe, Style: Stick World. Choosing it turns B-roll off; the switch stays.
- **What it makes:** what-if stories told to "you". Black stick figures on a light plain background, you are the one
  with the red scarf. 14 scene templates, 28 things drawn by code: thought cloud, two people talking, you walk to the
  thing, four signs in a row, you and them, A leads to B, a big number with exactly that many people, 100 people with
  the percentage marked. Nothing is downloaded and nothing is paid. Its own colors and the OFL fonts Rubik and Quicksand.
- **As the plan asks:** a blink every 3.5 to 4 seconds on the video's clock, feet that stay planted when walking, a
  camera that moves under 2% per shot. The blink and the feet were tested and also seen in the rendered frames.
- **One limit, your call:** a shot lasts at least 2 seconds, so a sentence under that shares a shot with the next one.
  The script writer is told to write 6 to 12 words, which gave 21 shots for 21 sentences (DECISIONS 153).
- **The AI only fills templates and names things.** A dead AI still gets a varied video by rule.
- **Speed:** 61 s of video renders in about 110 s (draft quality).
- Tests: Node 567 of 570 (the one red is `traffic-card.test.mjs`, red on main before; 2 live tests skipped), UI check
  0 errors, new `scripts/phase2/stickworld-e2e.mjs` 45/45 with the real free voice and real renders, Motion Frames'
  channel e2e 56/56. Rust not touched, not run again.
- Merged into `main` from branch `preset-stick-world` and pushed. No PR, no GitHub Actions run (`build.yml` runs only
  on a PR or by hand).
- Local installer built 2026-11-03 12:22 and installed over the old app:
  `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe` (109 MiB). The installed copy's own node,
  runner and engine rendered a real Stick World video (37/37 steps, 61 s of video in 124 s). The style list was not
  clicked in the installed window (screen access was declined this session); the installed runner does offer it.
- Samples: `C:/Users/gdp/Videos/IdeaToVideo-mintak/2026-11-03_stick-world_minden-sablon.mp4` (every template once) and
  `2026-11-03_stick-world_szabaly-alapjan.mp4` (planned by rule, no AI). Draft quality.
- Housekeeping: old build outputs removed, only the newest installer kept, so the next build compiles Rust from scratch
  (about 20 minutes; this one took about 20).

**Not tried yet:** a real AI on the plan and on the script's short "you" sentences (rule and a pasted script only);
Hungarian on this preset (the fonts have the letters, a rule-made video finds fewer things there); a video over 61 s.

**Next:** in a new chat, Phase 6 (Archive Collage). `docs/BUILD_PLAN.md`, "What later phases reuse", says what to start
from. Zoltan's own tries are still open: one what-if story on Stick World, one strange question on 3D Explainer, and
Phase 3's (one topic with research, one set of notes, one recording).

## Earlier (2026-11-03, 3D Explainer, DECISIONS 148 to 151)

**Phase 4 of `docs/BUILD_PLAN.md` is done.**

- **Where to find it:** a channel's recipe, Style: 3D Explainer. Choosing it turns B-roll off; the switch stays.
- **What it makes:** one strange question per video. 14 scene templates, 38 objects drawn by code: cutaway view,
  scale comparison, tank that fills, stairs, two sides on plinths, A leads to B, and more. One slow camera move per
  scene, plain cuts, its own colors and the OFL fonts Outfit and DM Sans. Nothing is downloaded and nothing is paid.
- **The AI only fills templates and names objects.** A dead AI still gets a varied video: rules pick scale, cutaway,
  versus, cause or question when the sentence really says that. A ratio the voice says is the ratio on screen.
- **Speed:** a 43 s video renders in about 86 s, the same pace as Motion Frames, so 8 minutes is about 16 minutes.
- **Your Motion wizard does not apply to this preset,** because the camera belongs to the scene. Your captions do.
- **three.js 0.180.0 (MIT)** is in the pinned engine, reduced to the one file a build reads.
- Tests: Node 547 of 550 (the one red is `traffic-card.test.mjs`, red on main before; 2 live tests skipped), UI check
  0 errors, new `scripts/phase2/explainer3d-e2e.mjs` 42/42 with the real free voice and real renders, Motion Frames'
  channel e2e 56/56. Rust not touched, not run again.
- Merged into `main` from branch `preset-3d-explainer`. No PR, no GitHub Actions run.
- Local installer built 2026-11-03 01:03 and installed over the old app:
  `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe` (109 MiB). The installed copy's own
  node, runner and engine rendered a real 3D video (43 s of video in 82 s). The style list and the B-roll switch were
  checked in `scripts/ui-mock`, not by clicks in the installed window (screen access was declined this session).
- Samples: `C:/Users/gdp/Videos/IdeaToVideo-mintak/2026-11-03_3d-explainer_minden-sablon.mp4` (every template once) and
  `2026-11-03_3d-explainer_szabaly-alapjan.mp4` (planned by rule, no AI). Draft quality.
- Housekeeping: old build outputs removed, only the newest installer kept, so the next build compiles Rust from scratch.

**Not tried yet:** a real AI on the plan and on the script's strange question (rule and stand-ins only); a video over
a minute; Hungarian on this preset (a rule-made video finds fewer objects there, and shows the neutral one).

**Next:** Zoltan tries one strange question on the installer, on a channel set to 3D Explainer, up to the render. Phase 3's
own try is still open too (one topic with research, one set of notes, one recording). Then Phase 5.

## Earlier (2026-11-02, Direction, Research and Shot map, DECISIONS 142 to 147)

**Phase 3 of `docs/BUILD_PLAN.md` is done.**

- **Start screen:** Script to video or Edit a recording (either one from any channel); a topic, or
  pasted text marked Finished or Notes; research on or off. The recipe holds the defaults.
- **Notes:** your ideas and way of speaking kept, no word target, and any number not in the notes or
  the approved brief goes back to the AI.
- **Research:** Gemini with Google Search. A tab with the brief, editable, with claims flagged; one
  click goes on. Sources go into the Publishing Card only. Another AI cannot search here, and its
  brief says so. A finished script is only checked, never changed.
- **Shot map:** a new stage and tab after the voice, no AI. Each shot starts on the word of its main
  text, a long one is cut at a pause, and the tab shows graphic or B-roll, camera, change, hero. A block
  you chose stays. Limit, also on the tab: a second line inside a block keeps the block's own animation.
- **Hero moments:** automatic. Free sources, then a Kie AI picture (Z-Image, about 0.004 USD, shown as
  0.01) moved in 2.5D here, then Kie AI video, which only ever goes out on a new yes.
- **Google Flow slot:** per shot, off by default: prompt, copy, exact length, mp4 back.
- **Week batch:** every mode. Pasted texts split on `---`, at most 7. With research on, each stops at
  its brief (Claude's decision, can be overruled).
- **Bug fixed from phase 1b:** the B-roll "source" link on the Preview tab could not open most
  addresses. New command `open_source_link` opens only what the video itself recorded.
- **One change from the plan's order:** the free B-roll search stays before the Preview; only money
  waits for the approval. DECISIONS 145 says why.
- Merged into `main` from branch `direction-research-shotmap`. No PR, no GitHub Actions run.
- Tests: Node 524 of 527 (the one red is `traffic-card.test.mjs`, red on main before; 2 live tests
  skipped), Rust 50, UI check 0 errors. `scripts/phase2/channel-e2e.mjs` 56/56 with the real free voice
  and a real render; a shot was seen in the real video to change on its word. Stand-ins only for the AI.
- Local installer built 2026-11-02 23:36 and installed over the old app:
  `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe` (109 MiB). The installed
  copy starts, its runner answers, and the new start screen took real clicks.

**Not tried yet:** a real AI on the brief and on notes, so **Google Search grounding has not run against
the real service**; a real paid picture and its look at 1080p; a real Google Flow clip; dropping an mp4
in the installed app (the button path is tested). Screens seen in `scripts/ui-mock`
(`?research=notes`, `?shots=1`), and in the installed app only as far as noted above.

**Open for Zoltan:** Google's terms on showing Search Suggestions with grounded answers (DECISIONS 143).

**Next:** Zoltan tries one topic with research, one set of notes and one recording. Then Phase 4.

## Housekeeping (2026-11-02, no new features)

- **Space:** 9.26 GB freed on C:, free space from 33.07 GB to 42.33 GB. Removed the Rust build
  output except the installer, `app/build`, `app/.svelte-kit`, the npm cache, render history, preview
  files, temporary test folders and the duplicate Kokoro model.
- **The next build is slower:** Rust compiles from scratch, and npm downloads again.
- **Installer kept:** `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe`.
- **`docs/BUILD_PLAN.md`:** new housekeeping rules, and Phase 9 (macOS build) added.
- **Backup:** every local branch pushed. Every branch's `build.yml` runs only on `pull_request` and
  `workflow_dispatch`, so no Actions run. No PR. Merged into `main` from `housekeeping-build-rules`.
- **Not touched:** `~/.cache/hyperframes` (727 MB) and `~/.cache/huggingface` (141 MB), other tools
  may use them.

## Earlier (2026-11-02, Recorded engine, DECISIONS 138 to 141)

**Phase 2 of `docs/BUILD_PLAN.md` is done.**

- **Where to find it:** a channel's recipe, Engine: Recorded. Four presets: Talking Head,
  Screen Recording, Screen Share, Profile Silhouette. The start screen then asks for the files.
- **The run:** words on this computer (Whisper, downloaded once, 79 MB), checked against the
  recording's sound; silences, filler words and repeated takes cut; chapters and big words by
  the AI or a rule; up to the existing Preview. Render, Publishing Card, Thumbnail and the
  publishing app are unchanged. Chapter times come from the real cut video.
- **The Recording tab:** every cut with a Put back, chapter titles, big words, the check.
- **Person cut-out and silhouette:** MODNet, Apache 2.0, downloaded once, 26 MB. Checked by eye
  in real renders: the word sits behind the head, the figure has its rim light.
- **Smooth cursor, only when safe:** on three of your real recordings the tracker followed enough to
  zoom, but other things moved on those screens, so the filmed cursor stays there. The clean
  test screen gets the smooth drawn one, with a known limit: at one stop of the test clip a sliver of
  the filmed cursor stayed visible (the recipe has a switch). Recordings with no voice stop with a
  sentence that says so.
- Merged into `main` from branch `recorded-engine`. No PR, no GitHub Actions run.
- Tests: Node 486 of 489 (the one red is `traffic-card.test.mjs`, red on main before; 2 live tests
  skipped), Rust green, UI check 0 errors. `scripts/phase2/recorded-e2e.mjs`, all steps with a real
  render: Talking Head 41, with cut-out on a real clip 38, with B-roll 49, Screen Recording 44, on a
  real recording with real speech 38, Screen Share 44, Profile Silhouette 39. Screens seen in
  `scripts/ui-mock` (`?recorded=talking-head`), not in the installed app.
- Local installer built 2026-11-02 20:49 and installed over the old app:
  `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe` (109 MiB). The installed
  copy's runner transcribed a real clip.

**Not tried yet:** a real AI on the plan (the rule only); a recording over a minute; a real
side-angle take with a separate front take (a front-facing clip stood in); Hungarian speech (no
Hungarian recording with sound was at hand).

**Next:** Zoltan tries one real recording on the installer. Then Phase 3.

## Earlier (2026-11-02, merge and new phase order)

- **`broll-engine` is merged into `main`**, which brings Phase 1 (`channel-presets`) too.
  No PR. `engine/node_modules/` and `itv-local-build.log` are ignored by the new root
  `.gitignore`.
- **A push to `main` starts no GitHub Actions:** `.github/workflows/build.yml` runs only on
  `pull_request` and `workflow_dispatch`, and no PR is open. Never open a PR, a PR starts it.
- **`docs/BUILD_PLAN.md` has the new order:** 2 Recorded engine, 3 Direction, Research and
  Shot map, 4 3D Explainer, 5 Stick World, 6 Archive Collage, 7 Night Case File, 8 Soft Clay
  Chronicle. New clean room rules: no source that asks for attribution, nothing about sources
  in the YouTube description, never "Vox" or any other brand name.


## Earlier (2026-11-02, B-roll engine, DECISIONS 137)

**Phase 1b of `docs/BUILD_PLAN.md` is done.**

- **Engine:** `runner/broll/engine.mjs`. For each stretch the cheapest source that
  fits: public domain film (Prelinger, NASA, Wikimedia Commons), a free still moved
  in 2.5D on this computer (`broll/parallax.mjs`, `broll/depth.mjs`, rendered by
  HyperFrames, about 70 s a clip), Pixabay (the existing integration and key), then
  a paid Kie AI clip.
- **Paid clips:** off by default. Per channel in its recipe: a switch, a most per
  video, a most per month. Seedance 1.0 Lite, 0.12 USD a 5 second clip at 720p. The
  Preview tab lists the scenes and the total; nothing is spent until "Approve and
  spend". Kie AI key in the keychain, tested with the free balance call: 80 credits,
  about 0.40 USD.
- **Open for Zoltan:** Kie AI's terms do not say who owns the output; only its product
  page says "Fully licensed for business use" (BUILD_PLAN, phase 1b).
- **A recipe locked before this keeps B-roll off:** turn it on in the channel's recipe.
- **Ledger:** every clip in `assets_license.json` with source or model, license or
  terms, author, prompt, cost, date.
- Branch `broll-engine`, committed, not pushed. Tests and the installer: see DECISIONS 137.

**Not tried yet:** a real paid clip; a real AI on the plan and the frame check (stand-ins
and the rule through a real render only).

**Next:** Zoltan turns B-roll on for one channel and tries one video.

## Earlier (2026-11-02, channels and presets, DECISIONS 132 to 136)

**The plan is `docs/BUILD_PLAN.md`. Every session reads it first and does only
the next "todo" phase. Phase 1 is done, Phase 2 is next.**

- **Home is the channel screen:** pick a channel, its locked recipe, idea or
  script in, video out, stopping at the Preview. Advanced toggle in the top bar:
  the wizards are behind it, nothing was deleted.
- **Preset engine:** `runner/presets/`. Preset 1, Motion Frames: 13 templates,
  the channel's zg-frames blocks first, bundled components second. The LLM only
  fills templates; a dead AI still gives a video.
- **Free voice:** Kokoro on this computer, word times from the model itself.
  An option: Zoltan's channels keep his ElevenLabs clone. Music by code.
- **Asset license module:** `runner/assets/`, `assets_license.json` per video.
- **Week batch:** 7 scripts in one run, queued on the channel screen.
- Branch `channel-presets`, **not committed**. Tests: Node 393 of 396 (the one
  red is `traffic-card.test.mjs`, red on main before; 2 live tests skipped),
  Rust 49, UI check 0 errors, e2e 54/54, channel e2e 29/29 with the real voice
  and render.
- Local installer built 2026-11-02 16:46 and installed over the old app:
  `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe`
  (109 MiB). No public installer, no GitHub Actions.

**Not tried yet:** a real AI on the template planner (stand-in answers and the
rule-based plan through a real render only); the `overlay` avatar against HeyGen
(costs credits); Openverse live (its server gave a 504 that day). The Library
of Congress search is blocked by a Cloudflare bot check; Wikimedia Commons works.

**Next:** Zoltan tries one video on the local installer and decides the open
licence table in `docs/BUILD_PLAN.md`. Then Phase 2, Archive Collage.

## Now (2026-10-29, thumbnails, DECISIONS 131)

- **Tab 7 "Thumbnail"** after Your video: With my face / No face, 3
  variants from the chosen YouTube title, the Brand colours and font, at
  most 4 words, strong contrast, a phone-size preview, free word edits,
  Regenerate one or all, Pick. The price is asked before every paid call.
- **Pictures:** Gemini `gemini-nano-banana-2.1` with the existing Gemini key
  ($0.0336 a picture, about $0.11 for 3), Pro in the picker, free test
  pictures. The app sets the words itself (HyperFrames snapshot), never the
  AI.
- **Profile photos** once per Identity (up to 3): Identity, Voice & Avatar,
  or right on the Thumbnail tab. In the Identity export like the logo.
- **Card:** optional `thumbnail` block (base64 JPEG under 1 MB), still
  `video-publishing-card/1`; Send to Publishing carries it. PDT side: its
  own chat, started 2026-10-29 from the prompt.
- Merged into main (PR #20, `25a50de`). Local installer built 2026-10-29
  15:13: `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe`.
  No public installer, no GitHub Actions.
- Tests: Node 341 of 344 (the one red is `traffic-card.test.mjs`, red on
  main before; 2 live tests skipped), e2e 54/54 (10 new thumbnail steps
  with the real engine), Rust 49, UI check 0 errors.

**Next:** Zoltan tries one video with real pictures (about $0.11, his Gemini
key needs billing on), with and without the face, on the local installer.

## Now (2026-10-28, full scene catalog, DECISIONS 130)

- **All 234 registry components** are bundled at the pinned commit, with the
  same lock and a new licence check. DECISIONS 56 is closed: "all 234".
- **Catalog** `library/catalog.json`: what each component shows, when it
  fits, role, needs, strong and weak points, an example, status. Written from
  the component files and from test renders of two topics in two looks.
  **25 on, 209 off** (72 paste-in recipes, 48 fail the check in their
  finished state, 1 lint, 19 empty or identical pictures, 69 own fixed
  content, placeholders or own colours). Never deleted, the reason is in the
  catalog. Re-test: `scripts/catalog/test-components.mjs`, then
  `build-catalog.mjs` (docs/scene-catalog.md).
- **Planning in two steps:** the whole catalog gives 3 to 5 candidates per
  scene, then the candidates' full code gives one pick with a reason. No
  component twice in a row, a use limit per video, the channel's last
  videos ranked lower (`<identity>/scene-history.json`).
- **Picture check** after the build (Preview tab, Autopilot asks): the AI
  judges two frames of every scene and swaps the ones that do not fit or do
  not read well, then those are checked again.
- **Price first:** planning, a swap, a change and the picture check show
  their price before they run.
- **Brand:** block packs (the ZG archetypes) are no longer planned; old
  tables build in the Identity's Brand. The pack files are untouched.
- **Build gate:** every scene is judged once it has landed.
- Tests: Node 329 of 332 (the one red is `traffic-card.test.mjs`, red on
  main before; 2 live tests skipped), e2e 44/44, Rust 48, UI check 0 errors.

## Now (2026-10-27, check report, DECISIONS 129)

- **"hyperframes check gave no readable report"** fixed: the engine's
  output was cut into lines piece by piece, so a long check report could
  break in two. Not a version problem: the app keeps its pinned engine
  0.8.181; the "update available" note in the report is only a notice.
- Tests: Node 322 of 323 (the one red is `traffic-card.test.mjs`, red on
  main before this change too). A real check on the 2026-10-26 video with
  the installed engine: 0 errors.
- Installer built locally on branch `fix-check-report` (2026-10-27 17:44):
  `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe`.
  Not pushed, no PR yet. Next: install it over the old app and run a video
  through the check again.

## Now (2026-10-23, playlist bridge lines, DECISIONS 128)

- **Script gate:** a lesson of a course or playlist gets "watch the previous
  one first" after the hook (from lesson 2) and "next, watch ..." (or "start
  from lesson 1" on the last) at the end. Made from the current order when
  the script is written, at most 12 seconds each, the comment calls as the
  video has them.
- Tests: Node 318 green, e2e 44/44.

## Now (2026-10-23, many channels, DECISIONS 127)

- **Home, Channels board:** one row per Identity and playlist: done "X of
  N", next video and its step, Sent to Publishing, Uploaded. Open goes to
  that Identity and that video's step.
- **Uploaded tick** (Your video tab and the board): the YouTube link and
  the date; then the 3 comment keywords and "Open vidrev.app". Upload stays
  manual.
- **Wizards, Playlist Planner:** Traffic Card or typed answers, vidIQ
  research, AI plan (8 to 16 videos, why), editable table, AI outline, then
  "Create N videos" through the course import. Each paid step asks first.
- **Identity, YouTube Channel & Audience:** "Import card (.md)" keeps the
  Evergreen Traffic Card and fills name, audience, topic and promise,
  language.
- **Import labels:** "Course or playlist".
- Tests: Node 313 green, Rust 48, e2e 44/44, UI check 0 errors. Not
  committed yet, no installer built.

**Next:** Zoltan tries the planner with a real Traffic Card and his vidIQ
key (real credits and AI tokens), then one video through to Uploaded.
Backlog: vidrev "Tell vidrev" through `/api/v1/cards/{id}/published`.

## Most (2026-10-20, HyperFrames 0.8.181)

- **Motor:** `hyperframes` és `@hyperframes/shader-transitions` 0.8.181,
  `gsap` 3.15.0, új engine lockfile (DECISIONS 126).
- **Render:** mindig a letöltött chrome-headless-shell; ha nincs meg, a
  render előtt letöltődik ("Downloading the render browser"). Rendszer
  Chrome tartalék renderre nincs. A render rövid ideiglenes mappába ír
  (`<tmp>/itv-r`), így hosszú útvonalon sincs ENAMETOOLONG.
- Tesztek helyben: Node 299 zöld, e2e 44/44 hosszú útvonalon is, UI check
  0 hiba. Telepítő nem készült, a branch nincs pusholva.

## Most (2026-10-20, tech stack átnézés)

- **HeyGen v3** (határidő 2026-10-31): minden hívás már v3, a doksival újra
  összevetve, kódcsere nem kellett (DECISIONS 116, 125).
- **ElevenLabs**: `eleven_v4`, `/v2/voices`, nincs kivezetett modell. A Music
  még `music_v1`; a `music_v2_5` fülpróbára vár.
- **Függőségek**: app patch/minor frissítés és `cargo update`; svelte-check 0
  hiba, Rust 48, Node 293 zöld.
- **Backlog:** SvelteKit 3 / TypeScript 7 később (a HyperFrames 0.8.181
  kész, DECISIONS 126).

## Most (2026-10-16, CTA teljes szöveg)

- **CTA wizard** (DECISIONS 124): a "What they get" mező 600 karakter, 4
  soros; a kulcsszót tartalmazó teljes hívást a HeyGen klip szóról szóra
  mondja, az előnézet is így mutatja. Branch `status-installer`, commitok
  `196e1e9` és `ddaa76d`.
- **Telepítő** helyben épült:
  `app/src-tauri/target/release/bundle/nsis/IdeaToVideo_0.1.0_x64-setup.exe`.
  GitHub Actions nem futott.
- **Backlog:** "Generate now" gomb a CTA kártyán (egy klip azonnal, egyesével).

**Következő:** Zoltan a három CTA klipet egyenként legyártja (GUIDE, COURSE,
TRIGGER), és megnézi, hogy API-ról vízjel nélkül jön-e.
## Most (2026-10-11, Course import)

- **Course import** (121, branch `course-import`, PR a main felé): a
  Minicourse oldal "Course Content Structure" fájlja (vagy a kimásolt
  szövege) leckénként egy előkészített ONE Video lesz. Settings, Import &
  Export: fájl és beillesztés, előnézet, "Create N videos". Kitöltve: cím,
  kulcsszó, hook, script seed (teach, do, review a percekkel), zárómondat,
  YouTube cím és leírás, a kurzus és a playlist adatai.
- **Videos, "Course" szűrő:** a leckék playlist-sorrendben az állapotukkal,
  a playlist link, "Export Course Content Structure". Újraimport: csak a
  kézzel át nem írt értékek frissülnek, duplikátum nincs.
- **Video tab:** "Playlist: position N of M" a linkkel. Feltöltés nincs, az
  kézi marad a YouTube Studio-ban, sorrendben.
- **Video Publishing Card: opcionális `series` blokk** (122), a séma marad
  `video-publishing-card/1`. A PDT ezt a leírást másolja.
- Az import semmit nem indít el (nincs AI, HeyGen, render). Telepítő nem
  készült.
- **Backup** (123): a kurzus-csoport (`_courses`) és videónként a
  `seed.json`, `course-import.json`, `packaging.json` a mentésben van, és
  visszatöltéskor visszajön. A `packaging.json` eddig hiányzott minden
  videó mentéséből, ez is javítva.
- **Telepítő** (Windows, build `e047179`, a PR #16 és #17 merge után):
  `C:/Users/gdp/ITV-sandbox/share/IdeaToVideo_0.1.0_e047179_x64-setup.exe`
  (106 MB). Benne van minden a mainről; csak a `ci-test-order` branch
  nincs (CI beállítás, szándékosan a 4. fázis végére vár).
- Tesztek: Node 293 zöld (2 éles kihagyva), Rust 48, e2e 44/44, UI check 0
  hiba; a felület a `scripts/ui-mock`-kal megnézve (`?course=1`).

**Következő:** Zoltan kézi próbája egy valódi kurzusfájllal (az `e047179`
telepítővel); a PDT oldalon a `series` blokk olvasása. A korábbi pontok
állnak: a HeyGen éles próba, amikor van keret.

## Most (2026-10-08 este)

- **Videónként négy választás a hívásokra** (120): feltöltött klip, HeyGen új,
  HeyGen korábbi, avatar nélkül; nincs alapértelmezett, a HeyGen soha nem
  automatikus. Szürke opció mellett link a pótláshoz.
- **Javítva a naplóból:** a Script tab packaging (cím, összefoglaló, tagek)
  és a tokens.css import a telepített appban (a mag engedélylistája), teszttel.
- Telepítők (Windows és Mac): a merge után, a G:/My Drive/IdeaToVideo-pilot/ alá.

## Most (2026-10-08, UI egyszerűsítés)

- **Új felső menü** (119): Home, Videos, Wizards, Identity, Settings. Home:
  "Ready to make videos?" lista és a legutóbbi videók. Settings,
  Connections: minden kulcs egy oldalon, Identityként felülírható.
  Settings, Import & Export: minden import és export egy oldalon. Wizards,
  CTA: a házi hármas nagyban, klipforrással ("Generate with HeyGen" új
  móddal). Videó tabok: egy fő gomb, a többi Advanced alatt; a kész videó
  fő gombja "Send to Publishing".
- Funkció nem veszett el, csak máshova került; a régi helyeken link.
- Tesztek: Node 279 zöld, Rust 48, e2e 39/39, UI check 0 hiba. Telepítő
  nem készült (Zoltan).
- QUICKSTART frissítve az új helyekkel (`G:/My Drive/IdeaToVideo-QUICKSTART-Zoltan.md`).

**Következő:** Zoltan kézi próbája az új menüvel (a következő telepítővel);
a HeyGen éles próba, amikor van keret ("Generate with HeyGen" CTA klippel együtt).

## Most (2026-10-08)

- **Mac v1** (118): aláíratlan .dmg Apple Silicon gépre, a CI-ban
  indítási próbával; az arm64 ffmpeg új forrása (a régiből szűrők
  hiányoztak). Leírások: `docs/pilot/install-guide-mac.md`,
  `docs/pilot/send-logs.md`; a Windows leírás az új részekkel frissítve.
  A telepítők (build `da2d41a`, PR #12): `IdeaToVideo_0.1.0_da2d41a_aarch64.dmg`
  és `IdeaToVideo_0.1.0_da2d41a_x64-setup.exe` a `G:/My Drive/IdeaToVideo-pilot/`
  mappában, a Windows-os a `C:/Users/gdp/ITV-sandbox/share/`-ben is. Következő
  lépés: a Mac-es barátok próbája, a naplóik alapján javítás.

- **HeyGen v3** (116): minden HeyGen hívás már v3 volt; teszt rögzíti, hogy
  nincs v1 vagy v2 hívás. Határidő 2026-10-31 rendben.
- **Unsplash** (117): kép-forrás a Pixabay mellett, saját Access Key,
  Demo módban látható. Megjelölés az appban, download tracking, licenc-rekord.
- Tesztek: Node 277 zöld (2 éles kihagyva kulcs nélkül), Rust 48, e2e 39/39.

- Unsplash éles keresés Zoltan kulcsával: zöld (5/5). PR #10 merge-ölve.

**Zoltan döntései (2026-10-08):**
- **Unsplash Production kérelem: nem lesz soha.** Az Unsplash Demo módban
  marad (50 kérés óránként), és ez így végleges.
- **HeyGen éles próba:** elfogyott a HeyGen keret, 1-2 hét múlva jön
  (`runner/heygen-v3.test.mjs`, HEYGEN_API_KEY-jel). A határidő 2026-10-31.
- **Mac build:** másik, külön chatben készül, nem itt.

**Következő:** a HeyGen éles próba, amikor van keret; a Mac build a külön
chatben; utána CI és egy közös telepítő.

## Most (2026-10-07, este)

**Publikálási csomag kész** (Zoltan döntései 2026-10-07, DECISIONS 112-115;
PR #6, #7, #8, mind merge-ölve):
- **15 kulcsszó szó szerint a vidrevből**, kulcsszavanként legfeljebb egy
  szegmens; Settings, Identity, CTA: 3 sor x 5 kártya, Add/Replace, Delete
  (112).
- **Csomagolás a Script tabon** (86 frissítve, 113): cím-ötletek,
  összefoglaló, tagek a scripttel; a választott cím a script címe; a user
  választása megmarad újraírásnál. A Video tab ebből és a pontos adatokból
  rakja össze a YouTube szövegeket, másolás gombbal.
- **Video Publishing Card** (114): `<video>.card.json`, séma
  `video-publishing-card/1`, `cardId` projektenként, `packaging` mező.
- **Send to Publishing** (115): Settings, Publishing (cím, token a
  kulcstárban), POST `/api/v1/cards`, mock szerver
  (`scripts/publishing-mock.mjs`).
- Tesztek: 272 Node, 48 Rust, e2e 39/39 (az e2e jelenettáblája javítva).
- **Telepítő nem készült** (Zoltan, 2026-10-07): a Mac build és a CI után,
  egyben.

**Következő:** Zoltan kézi próbája a mock szerverrel; a PDT végpontja
ugyanerre a szerződésre; utána Mac build, CI, egy közös telepítő.

## Most (2026-10-06, este)

**AI B-roll: megépült, Zoltan jóváhagyására vár** (branch `ai-broll`, PR a
main felé, DECISIONS 98-99, `docs/ai-broll.md` 8). HeyGen Video 1 a meglévő
HeyGen kulccsal; Settings, Identity, Footage: kapcsoló (alapból ki),
generátor, minőség (480p, 768p alap, 1080p = HeyGen 2k, háromszoros ár),
plafon csúszkán (1-10 USD, alap 1), és külön "AI B-roll library". Scenes
tab: "Make B-roll clips" (AI terv, átírható képleírás, pipa, ár, plafon,
egyenleg, Make, Make again, Remove). Próba mód a telepítőben ("Test clips
(free, placeholder)"), így a teljes menet kredit nélkül kipróbálható.
Valódi HeyGen hívás nem volt. Tesztek: 231 Node, 47 Rust, e2e 39/39 (a próba
móddal a renderig).

**Nyitott pontok:**
1. **Az első valódi HeyGen Video 1 próbaklip** (legfeljebb 5 mp, 768p, kb.
   0,15 USD, októberben fele): amikor lesz API kredit (1-2 hét), és csak
   Zoltan kifejezett jóváhagyásával. Ellenőrizni: a rendelés és a letöltés
   él, a 768p minősége 1080p-s videóban, a valódi ár a számlán (a becslés
   rendes árral számol), a gyártási idő (a haladásjelző becslése: kb. 45 mp
   klipenként, tipp), és hogy a HeyGen 402-es "api credits" hibája emberi
   mondattal jön-e.
2. A `ci-test-order` branch (cd9a3e9, a CI runner tesztjei a könyvtár
   letöltése után) **a 4. fázis végén kerül PR-be**, mert Actions percet
   fogyaszt.
3. **Avatar, külön chatben** (Zoltan, 2026-10-06, DECISIONS 100):
   motorválasztás a Settings, Identity, Voice and avatar oldalon (Avatar
   III, IV, V, az `engine` mező; **alap: Avatar III**, a legolcsóbb; csak a
   look által támogatott motorok, becslés motoronként; ma az app nem küld
   motort, így a HeyGen alapja, az Avatar IV fut). És "Import from HeyGen"
   a CTA-szegmensekhez (`GET /v3/videos`, ingyenes; ki kell próbálni,
   hogy a webes felületen készült videók is benne vannak-e). Addig a
   GUIDE, COURSE, TRIGGER szegmenst Zoltan a webes HeyGenből tölti le, és
   feltöltésként adja hozzá (ingyen). Kérdés a próbán: ad-e az Avatar III
   átlátszó hátterű (WebM) klipet.

## 3. fázis, branch `phase-3` (frissítve 2026-10-07)

**Itt kezdd:** `docs/hatralevo.md` (a sorrend és mi kész), utána
`docs/video-quality-plan.md` (a videóminőség terve), a DECISIONS 101-109.
PR #5, merge-ölve a mainbe (2026-10-07).

**Zoltan sorrendje (DECISIONS 103):** (1) élénkebb alap, (2) ikonok, (3)
kimondott szó és feliratok, (4) a 39 archetípus csomagként, (5) Scenes
varázsló, (6) kép és videó források, utána telepítési leírás, új telepítő,
Zoltan próbája Windows Sandboxban; csak ezután README, `release.yml`, updater.
Zoltan kérése: kérdés nélkül haladni a javaslatok szerint.

**Kész ebben a fázisban:**
- avatar motorválasztás (alap Avatar III), Import from HeyGen, szegmens szöveg
  1500 karakter (101); sampler a 11 presettel, olvashatóság, betűköz,
  THIRD-PARTY-NOTICES (102);
- élénkebb alap: folyamatos kamera, új kép 3-5 mp-enként (103); tempó
  választható, Pixabay kulcs (104; a Coverr kivéve, 108);
- ikonok: Lucide, Tabler, Iconoir a rajzos jelenetben (105);
- 15 felirat-stílus és a kimondott szó kiemelése (106);
- blokk-csomagok (`.itvpack`), Import, Export a Settings, Identity, Scenes
  oldalon; a 39 archetípus márkanyom nélkül és eredetiben (107);
- Open Sans; Zoltan ZG/C2C márkája importálható Identity-fájlban:
  `C:/Users/gdp/ITV-packs/ZG-C2C.identity.zip` (109, `C:/Users/gdp/ITV-packs/README.md`).

**Kész a Scenes varázsló** (DECISIONS 110) **és a Pixabay keresés** (111: a
Scenes tabon, fotó lassú ráközelítéssel). Kész az egyoldalas angol telepítési leírás (`docs/pilot/install-guide.md`) és az új
telepítő (`C:/Users/gdp/ITV-sandbox/share/IdeaToVideo_0.1.0_981636b_x64-setup.exe`, 106 MB).
**A 3. fázis lezárva (2026-10-07):** PR a mainre, Zoltan jóváhagyásával merge; a
README is kész. A Sandbox-próba elhagyva, a telepítőt Zoltan próbálja, a hibákat megírja.
**Következő:** Zoltan próbája; a későbbi, ingyenes teendők (updater, `release.yml`,
`ci-test-order`, a GSAP licenc-kérdés eladás előtt) a `docs/hatralevo.md`-ben.

**Tesztek:** 266 Node, 47 Rust, UI check 0 hiba. Telepítő: `IdeaToVideo_0.1.0_981636b_x64-setup.exe`.
Mintavideók: `C:/Users/gdp/Videos/IdeaToVideo-mintak/`.

Régebbi sorrend: utána a 3. fázis (pilot).

## Előtte (2026-10-06)

**A 2. fázis lezárva** (DECISIONS 97). Előtte Zoltan c105d15-ös próbájának
hibái javítva (DECISIONS 96, `feedback/2026-10-06/NOTES.md`): a check a
kamera nélküli lapon fut (a Preview build hatszor elbukott a 9. jeleneten,
pedig a render jó volt); **Eleven v4 az alap**, a v2 nem kap nyelvkódot; a
Preview build nem állítja vissza a jóváhagyott avatart (a kapuk sorrendje a
tabok szerint); a "Get a key" linkek nyílnak; az elfogyott Claude kredit
emberi mondattal. Tesztek: 218 Node, 47 Rust, e2e 33/33. SPEC és PRD menet-
leírása a kódhoz igazítva.

**Következő volt: AI B-roll** (kész, lásd fent). Előtte érdemes egy új telepítővel (a lezárás commitjával)
egy magyar ONE Videót renderig vinni. A Drive tükör a 3. és 4. fázis után
frissül. A Mac build a 3. és 4. fázis után (DECISIONS 95).

## Hol tartunk

**Az 1. fázis kész**, a kimenete megvan: telepíthető app, ami scriptet ír. Zoltan a
saját gépén telepítette, végigment az onboardingon a saját Gemini kulcsával, és
írt és jóváhagyott egy scriptet (2026-09-30).

- `runner/`: Node sidecar, 38 teszt (`npm test`), új: `suggest-channel`.
- `app/src-tauri/`: Rust mag (config, OS kulcstár, sidecar, CSP, átköltöztetés a
  Studio névről), 15 teszt (`cargo test`).
- `app/src/`: Svelte 5 UI, onboarding 12 lépés, Settings, Projects, 1. kapu,
  `ITV-...` hibakódok. Kinézet: design-system "Shine" tokenek build közben.
- `scripts/fetch-sidecars.mjs`: Node 24.16.0, rögzített SHA256.
- CI: `.github/workflows/build.yml`, Windows + macOS, csak PR-re és kézzel.
- Mérések: `docs/ffmpeg.md` (döntés: DECISIONS 43), vidIQ (DECISIONS 42).
- Telepítő: `IdeaToVideo_0.1.0_x64-setup.exe` (25 MB, aláíratlan).

A kézi tesztben talált hibák mind javítva: runner útvonal (`\\?\`), modellnév,
Settings megnyitás, üres kulcsteszt, eltűnő hibaüzenet.

## Következő lépés

**2. fázis, branch `phase-2`.** Terv: `docs/phase-2-plan.md`, a Mozgás varázsló
specifikációja: `docs/motion-wizard.md`. A fázis közben irányt váltott: **D út**
(DECISIONS 48-54): az app saját könyvtárat kap a HyperFrames registry
komponenseiből, és saját pipeline-kódot.

Kész (2026-09-30):
- Névigazítás; CI PR-en csak Windows, a macOS kézi (Claude indítja).
- `engine/`: saját render lánc (hyperframes 0.8.22, gsap 3.14.2, lockfile),
  `scripts/fetch-engine.mjs` (154 MB).
- `library/components.json` + `scripts/fetch-library.mjs`: registry komponensek
  (titlecard-lockup, per-word-rise, kinetic-type-swap, count-up, chart-story,
  grid-card-assemble, vox-annotate, cta-close), rögzített commit, SHA256 lock,
  helyi GSAP. Témaváltozóik: `--bg`, `--fg`, `--brand`, `--accent`,
  `--accent-2`, `--font-display`.
- ffmpeg sidecar (Windows BtbN 8.1.2, macOS ffmpeg-static 6.1.1) képesség-
  ellenőrzéssel.
- Chrome az app helyi adatmappájába (`runner/tools.mjs`), "Download now" sáv.
- Hang kapu: ElevenLabs és Gemini TTS (mondatonkénti időzítés), hangminták,
  saját zenefájl, ElevenLabs Music, keverés -14 LUFS-re, UI lejátszókkal.
- Saját mondattábla (`runner/timing/sentences.mjs`).
- lint + check és render runner parancs.
- Telepítő utoljára 100 MB (2026-09-30, a 2. kapuval).

- **Registry-próba kész** (2026-09-30): `runner/gates/build/assemble.mjs` a
  jelenet-táblából és a `sentences.json`-ból megírja a `build/`-et, jelenetenként
  a saját hosszára illesztett komponens-másolattal. `scripts/phase2/pilot.mjs`:
  15 jelenet, 50 mp, két téma, lint + check 0 hiba, render 112 mp (kb. 2,2 perc
  gépidő videópercenként). Találatok: a HyperFrames minden változót CSS-változóként
  is kiír (az `accent` ezért nem mehet be változóként, a téma `--itv-*` néven
  él); a komponensek további téma-tokeneket olvasnak (`muted`, `surface`,
  `border`, `radius`, három betű).
- **Könyvtár: 15 komponens** (DECISIONS 55), mondat-szerepek szerint.
- Telepítő a 2. kapuval: Zoltan telepítette, a hang és a zene rendben (2026-09-30).
- Tesztek: 103 Node, 17 Rust, zöld.

- **3. kapu kész** (2026-09-30): `runner/gates/scenes/`, az AI a 15 komponensből
  tervez szerepek szerint (`roles.mjs`), ellenőrzés, egy javító hívás, csere
  ugyanabban a szerepben, Custom szöveg, hiányzó szerepek naplója. Határok:
  DECISIONS 57. UI: `SceneGate.svelte`. Valódi LLM-mel Zoltan próbálja ki.
- **4. kapu kész** (2026-09-30): `runner/gates/review/`, build + lint + check +
  kontakt lap (jelenetenként egy kocka a vége előtt), jóváhagyás, utána render
  az appból (minőség, haladás, lejátszó, "Show in folder"). UI: `ReviewGate.svelte`.
  E2E a runner parancsokkal: build 27 mp, render 110 mp egy 50 mp-es videóra.

- **13. és 17. kész** (2026-09-30, a 20:17-es telepítőben még nincs benne):
  render után `.srt` felirat és YouTube fejezetlista a videó mellé
  (`runner/gates/render/export.mjs`, "Copy chapters"); "Finish on Autopilot"
  gomb, ami a hátralévő kapukat Recommended módban végigviszi a renderig. A
  Custom szerkesztés (script, jelenet-tábla) mostantól nullázza a későbbi kapukat
  (SPEC 6).

- **Az első teljes videó az appból** (Zoltan, 2026-09-30): a visszajelzés és
  állapota: `feedback/2026-09-30/NOTES.md`. Javítva: üres jelenetvégek,
  keskeny betűk, vox-annotate ki (14 komponens), 0,6 mp szünet, -14 LUFS
  (DECISIONS 58).
- Varázslók indító leírásai: `docs/wizards/` (brand, motion, cta).

- **Kész még (2026-09-30), a feedback nyomán is:** haladásjelző és ébren
  tartás; a 4. kapu magyarázata és állóképei; videó-kinézet a brand presetből
  (Blue Professional, Warm paper, DECISIONS 59); zene: ElevenLabs Music, saját
  fájl, kulcs nélkül nincs (DECISIONS 60, 62); 5. kapu: HeyGen avatar a saját
  narrációval (DECISIONS 61, 63); vidIQ kulcsszó-ötletek (DECISIONS 64);
  ElevenLabs saját hangok (v2); feliratok és fejezetek; Autopilot; e2e teszt
  (`npm run e2e`, 11/11). Tesztek: 103 Node, 17 Rust.

- **Kész még (2026-10-01), a 3. feedback kör után:** Settings összeomlás
  javítva (bindable fallback); projekt útvonal rögzítve a nézetben; avatar
  előnézetek párhuzamosan, százalékkal; új hangnál a régi jelenet-tábla
  törlődik, jóváhagyás csak illő táblára; Gemini 503-nál a másik Gemini
  modell; avatar elhelyezés: kivágott (HeyGen WebM, átlátszó háttér), kör,
  kártya, teljes kép; négy sarok, három méret; alap a Settingsben, videónként
  az 5. kapuban, átváltás költség nélkül (DECISIONS 65); telepítő ikon.
  Tesztek: 106 Node, 17 Rust, e2e 11/11. Utolsó telepítő: commit 862344b.
- **UI próbakörnyezet:** `scripts/ui-mock/` (a leírás a `prepare.mjs` fejében):
  az app felülete sima böngészőben, ál-Tauri maggal, ami minden hívást naplóz.
  Így került elő a Settings összeomlás. UI hibánál ezzel kezdd.

- **Hibátlanítás, 1. kör (2026-10-01, commit 833dbeb):** Settings hat
  aloldalra bontva, aloldalanként a beállító varázsló újrafuttatható;
  haladásjelző: nem áll meg 95%-on, óra, részlépés szavakban, mi fogy és mi
  nem, ne altasd el a gépet; app bezárásakor megszakadt lépés "failed" lesz.
  Állapot: `feedback/2026-10-01/NOTES.md`. Tesztek: 111 Node, 17 Rust, e2e 11/11.

- **Identity kész (2026-10-01)**, terv: `docs/identity.md`, DECISIONS 67.
  Két szint: App (`config.json` schema 2) és Identity
  (`identities/<id>/identity.json`); ONE Videos az Identity mappájában;
  kulcs-öröklés (App kulcs, az Identity saját kulcsa felülírja); választó a
  felső sávban (New, Duplicate, Import, Identity settings); Settings két
  csoportban; Duplicate a saját kulcsokkal (jelölő); Delete (a videók
  maradnak); **Identity export és import** zipben, kulcs nélkül (a mintázó
  üzlet, DECISIONS 71); Solo és Agency egy helyen (`edition.rs`, ma Agency);
  Jobs jelző, render-sor (1), egy kulcson egy munka; átállás a mai
  beállításból: "My Identity". Tesztek: 116 Node, 34 Rust, e2e 13/13; UI
  próba a `scripts/ui-mock`-ban (`?fresh=1`, `?tier=solo`, `?one=1`).

- **Mentés (Backup) és Napló kész (2026-10-01)**, terv: `docs/backup.md`,
  DECISIONS 66. Mentés: Settings, App, Backup (mappa, felhő-mappa
  javaslat, szint 1-4 méretbecsléssel, automatikus mentés jóváhagyás és
  render után, "Back up now"); ONE Videónként saját szint és állapot;
  "Restore from backup" a listában; első indításkor "Restore from a backup"
  (App beállítás és minden Identity, kulcs nélkül). Fájlnevek Zoltan
  szabálya szerint. Napló: `AppData/Local/app.ideatovideo.desktop/logs/*.jsonl`,
  minden kattintás, nézet, választás, hívás, runner lépés (újrapróbálás,
  modellváltás), hiba; kulcs és tartalom nélkül; soha nem törlődik magától.
  Összefoglaló: `node scripts/log-summary.mjs`. Javítva még: a jelenet-tábla
  sikertelen újratervezése után a korábbi, illő tábla jóváhagyható; "ONE
  Video" mindig egyes számban. Tesztek: 124 Node, 39 Rust, e2e 16/16.

- **Brand varázsló és szótár kész (2026-10-02)**, leírás: `docs/wizards/brand.md`,
  DECISIONS 72. Brand Identity Card Identity-nként (`brand/brand-identity-card.json`,
  generált `FRAME.md`); varázsló 7 képernyővel (Settings, Identity, Brand):
  galéria (11 HyperFrames preset és a Warm paper), logó világos és sötét
  (videóba nem kerül), színek olvashatóság-ellenőrzéssel és Fix gombbal,
  betűk, formák, név a képernyőn, valódi előnézet (mintavideó, 8-15 mp).
  18 helyi OFL betű (1,7 MB), mind a 10 tartalomnyelv betűivel; a render
  nem tölt le betűt (mérve). Szótár: Settings, Identity, Dictionary; a
  script prompt kapja, a gépi ellenőrzés az 1. és 3. kapuban jelez.
  Gemini 429-nél egyszer a másik Gemini modell. Közös varázsló-keret a
  Mozgás és a CTA varázslónak. Javítva még: a sikertelen jelenet-csere a
  videó `log.txt`-jébe is bekerül. Tesztek: 142 Node, 40 Rust, e2e 20/20.
- **Brand varázsló, második kör (2026-10-02)**, DECISIONS 73: Warm paper
  törölve; a galéria 163 kinézet (11 HyperFrames preset és mind a 152
  open-design stílus, "<márka> style" névvel, jogtisztán: csak tények,
  márkabetű helyett szabad betű); 35 helyi betű (2,8 MB); "Import
  tokens.css"; Export és Import Brand Identity Card. Zoltan előző próbája
  (a 6df985d telepítővel): a napló 0 hiba. Tesztek: 144 Node, 43 Rust, e2e
  21/21.
- **Mozgás varázsló kész (2026-10-04)**, DECISIONS 74, specifikáció:
  `docs/motion-wizard.md` 3. változat, megvalósítás: `docs/wizards/motion.md`.
  Identity-nként `motion.json`, minden ONE Video örökli. Minden a
  HyperFrames-é: 9 hangulat és 3 energia a transition overview-ból, 5 CSS
  átmenet a saját jegyzékéből, 14 shader a `@hyperframes/shader-transitions`
  csomagból (0.8.22), háttér-komponensek (Dot field, Aurora csak sötétben,
  átlátszó jelenet-talajjal), kamera a doktrína szerint (Off, Subtle
  jitter, Push in). Komponensek szerepenként, stílusukkal. Valódi előnézet
  (18 mp-es videó). Settings, Identity, Motion. Profil nélkül a build bájtra
  a régi. Zoltan próbája ezzel a telepítővel még nincs (a 2026-10-02-i második
  körös Brand telepítőt sem telepítette: a napló utolsó indítása az első
  körösé, 0 hiba).

## Sorrend innen (Zoltan, 2026-10-01): külön chatek

1. **Hibátlanítás: kész** (2026-10-01).
2. **Identity: kész** (2026-10-01). Zoltan kipróbálta: átnevezés, Export,
   Import, Duplicate, Delete rendben. A saját kulcs és a futó render melletti
   váltás próbája egy barátnál.
2b. **Mentés és Napló: kész** (2026-10-01, Zoltan döntése szerint a
   varázslók előtt). Utolsó telepítő: commit d2a83b1 (2026-10-01 23:29),
   benne a jelenet-tábla javítása (egy korábbi sikertelen csere vagy
   tervezés nem blokkolja a jóváhagyást). Zoltan próbája ezzel: mentés a
   `G:/My Drive`-ba, napló, és a "Zoltan Gero" Identity első videója.
   **Következő: 3. pont, Brand varázsló, új chatben** (a prompt a 2026-10-02-i
   chat végén; a munka első lépése a Zoltan próbájának napló-összefoglalója).
3. **Brand varázsló: kész** (2026-10-02), a szótárral és a helyi betűkkel
   (DECISIONS 72). Zoltan próbája az új telepítővel: Settings, Brand, Open
   Brand wizard végig, mentés, egy ONE Video újra a 4. kapuig; Settings,
   Dictionary; és a 2b-ből elmaradt mentés a `G:/My Drive`-ba (a naplóban
   nem volt nyoma, a config.json-ban nincs mentési mappa).
   A Brand körből nyitott kérdés nem maradt (DECISIONS 73).
4. **Mozgás varázsló: kész** (2026-10-04, DECISIONS 74). Zoltan próbája az
   új telepítővel: Settings, Identity, Motion, Open Motion wizard végig,
   Render preview, Save; egy ONE Video újra a 4. kapuig és renderig; és a
   Brand második köre (163 kinézet, Import tokens.css, kártya export és
   import). **Következő: 5. pont, CTA varázsló, új chatben** (a prompt a
   2026-10-04-i chat végén; Zoltan ott adja a pontos leírást).
5. **CTA varázsló: kész, első kör** (2026-10-05, DECISIONS 75, leírás és
   Zoltan K1-K14 válaszai: `docs/wizards/cta.md`). Comment Routing: a vidrev
   15 kulcsszava, alap GUIDE, COURSE, TRIGGER, 0-3 hely (eleje az ígéret
   után, közepe a legértékesebb szakasz után, vége a végképernyő előtt),
   bármelyik kulcsszó bárhol, saját "mit kap" szöveg, Identity-szintű
   `cta.json`, videónként az 1. kapuban. A CTA mondata saját `cta-close`
   jelenet, a gomb a hőmérséklet színében. A landing link csak a leírásba
   (K10). logo-brand-close kivezetve. Javítva még: a videó fő színe mindig
   olvasható (DECISIONS 76, Zoltan halvány rózsaszín jelenete). Tesztek: 171
   Node, e2e (a CTA-jelenettel).
   Ugyanebben a chatben még (2026-10-05): **publikálási adatok** a videó
   mellett (`publish.json`, séma `itv-publish/1`, és `comments.txt`, Export
   gomb, DECISIONS 77), **újrahasznosítható CTA-szegmensek** (feltöltés vagy
   HeyGen, kulcsszóhoz kötve, legfeljebb 30 mp, helyenként Narrator vagy My
   segment, "previously selected") és a **végképernyő farok** (alap 20 mp,
   DECISIONS 53 megvalósítva), DECISIONS 78; **"previously used" hang és
   avatar** Identity-nként (DECISIONS 79); Zoltan próbája után javítva
   (DECISIONS 80, `feedback/2026-10-05/NOTES.md`): üres állóképek, kilógó
   CTA-sor, script hossza, szegmens "auto", elemek a kimondáskor; második
   kör (DECISIONS 81). **Saját felvétel-könyvtár (B-roll)** Identity-nként,
   AI-leírással, vágásponttól induló, váltakozó darabokkal (DECISIONS 82);
   **Eleven v4** választható (83). Tesztek: 188 Node, e2e 31/31.
   Jelenet-tábla a 8 perces teszt után (DECISIONS 84). Tesztek: 188 Node,
   43 Rust, e2e 31/31. Utolsó telepítő: commit 5984811 (2026-10-05 18:06).
   **A UI kör kész, Zoltan próbájára vár** (2026-10-05, DECISIONS 85-90).
   - A ONE Video hat tabon (Script, Voice and music, Scenes, Avatar,
     Preview, Your video); központi munkalista, nincs dupla indítás;
     pontosabb haladásjelző; kártyás hang- és kétlépcsős avatar-választó;
     jelenet-javítás a Preview-ban; AI nélküli kiutak (saját script, Simple
     plan); Your video tab (Download, felhő-mappa, YouTube Studio a
     szövegekkel). DECISIONS 85-86.
   - Az app a tálcán él, az X nem lép ki (87).
   - Natural voice (humanizer) Off, Light, Strong, "Your own angle" (88).
   - AI-modell és effort lépésenként (Script, Scenes, Small texts), Change a
     tabokon; natív Claude csatlakozó az Anthropic SDK-val (89).
   - Stock kereső: terv kész, a pilot után (90).
   Tesztek: 204 Node, 43 Rust, e2e 33/33. Telepítő: commit 8ddcdd9
   (2026-10-05 23:46, 99 MB). Képek: `feedback/2026-10-05/ui-tabs/`.
   UI próba: `scripts/ui-mock` (`?stage=0..6`, `?slow=`, `?aifail=1`).
   **Hibátlanítás: kész** (2026-10-06, DECISIONS 91), a cél a megbízható
   futás és az átláthatóság. Stop gomb minden haladásjelzőn; folyamatfa
   (Windows Job Object), így a Stop, az őrkutya és a kilépés a Chrome-ot és
   az ffmpeg-et is leállítja; checkin 15 mp-enként (working, waiting,
   seems stuck), automatikus leállítás nélkül (DECISIONS 92);
   türelmes újrapróbálás (AI kb. 3 perc körökben, a sáv kiírja; hang és
   HeyGen hívásonként); nincs dupla fizetés (megőrzött hangblokkok, HeyGen
   megrendelések átvétele); két javító kör a scriptnél és a jelenet-táblánál,
   az ízlésbeli eltérés csak figyelmeztetés; lépésenként kiírva, lecsukhatod-e
   a gépet; alvás és csend jelzése; beragadt "Running" a mag tudása alapján;
   Autopilot folytatás megszakadás után; render állapot a projektben;
   felületi hibahatár; "Export diagnostics" zip. Tesztek: 210 Node, 47 Rust, e2e 33/33.
   Telepítő: commit c105d15 (2026-10-06, a checkinnel, 99 MB), Zoltan próbájára vár.
   **A 2. fázis lezárása: kész** (2026-10-06, DECISIONS 96-97): Zoltan
   próbájának hibái javítva, PR a main felé, merge. Utána az AI B-roll.
   **Stock kereső: felfüggesztve** (DECISIONS 93, 95, `docs/stock.md`).
   **AI B-roll (generált klipek): megépült** (2026-10-06, DECISIONS 94, 95,
   98, 99, `docs/ai-broll.md` 8): alapból kikapcsolva, HeyGen Video 1,
   480p, 768p, 1080p, plafon csúszkán alap 1 USD, az elkészült klipek a
   Footage alatt újrahasznosíthatóan, próba mód. Az első valódi klip a
   HeyGen kredit után, Zoltan jóváhagyásával.
   Később: az OpenArt kimarad;
   élő előnézet renderelés nélkül (K9 b, Zoltan még nem döntött);
   lokalizáció és fordítás (DECISIONS 86). A PDT import és a Translation
   Pack külön chatben a PDT repóban.
6. ~~Mentés (Backup)~~: kész, lásd 2b.

A **fázis vége megvolt** (2026-10-06): STATUS, DECISIONS, SPEC frissítve, PR
`phase-2` a main felé, merge (Zoltan előzetes engedélyével). A Drive tükör a
3. és 4. fázis után. A Mac build
(`gh workflow run build -f platforms=both`) a 3. és 4. fázis után, a kiadás
előtt (DECISIONS 95).

**Megoldva (2026-10-02, DECISIONS 72), a 14. lépéshez: betűk.** A HyperFrames minden `@font-face` nélküli
betűcsaládot a Google Fonts-ról tölt le (a Georgiát is EB Garamondra cseréli),
és a komponensek tartalékként `Inter`-t írnak. Megoldás: helyi OFL betűfájlok
`@font-face`-szel a buildben, így nincs hálózati hívás és idegen betű.

## Zoltan döntésére vár

Stratégia (nem az IdeaToVideo kódja, de a suite iránya): a Drive
`21_Strategy_Update_2026-10-02 (READ FIRST)` doksi, DECISIONS 71.

0. A mintázó üzlet: megerősítve (2026-10-02, DECISIONS 71 és a Drive 21-es
   doksi). Nyitva csak: az affiliate létra (97 vagy 297 USD-s GHL szint),
   "amelyik előbb jön".

1. ~~A kulcsszavas komment-CTA~~: kész (DECISIONS 75).
2. ~~A `docs/motion-wizard.md`~~: jóváhagyva és kész (DECISIONS 74).
3. A v1 videótípusa: explainer? Zoltan még nem döntött, a DECISIONS-be még nem
   kerül.
4. A teljes registry (234 komponens): érvek a DECISIONS 56-ban, Zoltan később
   átnézi. Javaslat a katalógus csoportjai szerint: DECISIONS 74 utolsó pont.
5. ~~A logo-brand-close~~: kivezetve (DECISIONS 75). Nyitott: a Brand
   varázsló "név a képernyőn" lépése eddig ezt mutatta a videó végén; most
   a név a videóban nem jelenik meg. Kell-e helyette valami?
6. ~~A publikálási adatok átadása~~: kész az IdeaToVideo oldalon (DECISIONS
   77); a PDT import, a Translation Pack és később az API a PDT repóban.

## Hogyan indul egy új session

A `docs/SESSION-PROMPT.md` promptja, a táblázat szerinti modellel és effort-tal.

Forrás: Drive `10_HyperFrames_Shippability_and_Documentation_Review`
https://docs.google.com/document/d/1fOLZnrikPn-A_2tl2XNZPJnsdO9AOd1XpUY2u4VF4_4/edit

Drive tükör: https://docs.google.com/document/d/19PougSc18s97PBKP6mr_CnQUnEulNgkfq1eckCPDqJI/edit

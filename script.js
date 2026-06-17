/* ===== Blockchain Crash Course — interactivity ===== */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const LS = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };

  /* ---------- Theme ---------- */
  const themeBtn = $("#theme-btn");
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    themeBtn.textContent = t === "dark" ? "☀️ Aydınlık" : "🌙 Karanlık";
  }
  applyTheme(LS.get("bc-theme", "light"));
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    LS.set("bc-theme", next); applyTheme(next);
  });

  /* ---------- Progress / completed topics ---------- */
  const checks = $$(".topic-check input");
  const totalTopics = checks.length;
  const saved = LS.get("bc-progress", {});
  function updateProgress() {
    const done = checks.filter(c => c.checked).length;
    const pct = totalTopics ? Math.round(done / totalTopics * 100) : 0;
    $("#progress-fill").style.width = pct + "%";
    $("#progress-text").textContent = `Tamamlanan konu: ${done} / ${totalTopics} (%${pct})`;
  }
  checks.forEach(c => {
    const id = c.closest(".module").dataset.topic;
    if (saved[id]) c.checked = true;
    c.addEventListener("change", e => {
      e.stopPropagation();
      saved[id] = c.checked; LS.set("bc-progress", saved); updateProgress();
    });
    // prevent toggling the <details> when clicking the checkbox label
    c.closest("label").addEventListener("click", e => e.stopPropagation());
  });
  updateProgress();

  $("#reset-btn").addEventListener("click", () => {
    if (!confirm("Tüm ilerleme (tamamlanan konular, flashcard durumu) sıfırlansın mı?")) return;
    LS.set("bc-progress", {}); LS.set("bc-flash", {});
    checks.forEach(c => c.checked = false); updateProgress();
    buildFlashcards(); alert("İlerleme sıfırlandı.");
  });

  /* ---------- Search ---------- */
  const search = $("#search");
  const sections = $$("section.card");
  search.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    // clear previous marks
    $$("mark").forEach(m => { const t = document.createTextNode(m.textContent); m.replaceWith(t); });
    if (!q) { sections.forEach(s => s.classList.remove("hidden")); return; }
    sections.forEach(sec => {
      const hit = sec.textContent.toLowerCase().includes(q);
      sec.classList.toggle("hidden", !hit);
      // auto-open modules that match
      if (hit) $$(".module", sec).forEach(m => {
        if (m.textContent.toLowerCase().includes(q)) m.open = true;
      });
    });
  });

  /* ---------- TOC active highlight ---------- */
  const tocLinks = $$("nav.toc a");
  const byId = {}; tocLinks.forEach(a => byId[a.getAttribute("href").slice(1)] = a);
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        tocLinks.forEach(a => a.classList.remove("active"));
        byId[e.target.id]?.classList.add("active");
      }
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  sections.forEach(s => obs.observe(s));

  /* =========================================================
     CHEAT SHEET DATA (slayt temelli)
  ========================================================= */
  const cheats = [
    ["Blockchain", "Şifreli, dağıtık, zincirlenmiş bloklardan oluşan veri tabanı / kayıt defteri.", "Bitcoin'in işlem defteri.", "Veri tabanından farkı: merkezsiz ve değiştirilemez."],
    ["Block (Blok)", "İşlemlerin toplandığı, max hacmi olan ve bir öncekine bağlı veri birimi.", "10 dk'lık Bitcoin işlemleri bir blokta.", "Blok ≠ blockchain; blok zincirin bir halkasıdır."],
    ["Hash", "Veriyi sabit uzunlukta tek yönlü bir özete çeviren fonksiyon.", "Veride 1 harf değişirse hash bambaşka olur.", "Hash ≠ şifreleme; hash geri açılamaz."],
    ["Nonce", "Aynı veriden farklı hash elde etmek için eklenen rastgele sayı.", "Madenci doğru hash için nonce'ı dener.", "Nonce ≠ hash; nonce girdideki değişkendir."],
    ["Node", "Ağa bağlı, işlemlerin kopyasını tutan bilgisayar.", "Bir bloğu doğrulayan PC.", "Node ≠ madenci; her node madencilik yapmaz."],
    ["Transaction", "Taraflar arası değer/veri transferi emri.", "AYSE→ALI 40.000 TL.", "İşlem geri alınamaz; sadece ters işlem yapılır."],
    ["DLT", "Verinin farklı merkezlerde dağıtık tutulduğu defter teknolojisi.", "Tally çubuklarının dijital hâli.", "DLT ≠ Blockchain; blockchain bir DLT türü."],
    ["Merkezsizlik", "Kontrolün tek otorite yerine ağa yayılması.", "Banka yok, ağ karar verir.", "Merkezsiz ≠ kontrolsüz; konsensüs vardır."],
    ["Konsensüs", "Node'ların bir bloğun geçerliliğinde uzlaşması.", "Çoğunluk onaylarsa blok eklenir.", "Konsensüs = uzlaşma; PoW bir konsensüs yöntemidir."],
    ["Mining (Madencilik)", "İşlem gücüyle doğru hash/nonce bulup blok ekleme + ödül alma.", "Madenci blok ekleyip kripto kazanır.", "Madencilik = doğrulama+ödül, sadece 'para basma' değil."],
    ["Genesis Blok", "Zincirdeki ilk blok.", "Bitcoin'in 1. bloğu.", "Genesis'in önceki hash'i yoktur."],
    ["Merkle Root", "Bir bloktaki tüm işlem hash'lerinin tek köke indirgenmiş hâli.", "İşlemin bloğa ait olduğunu hızlı doğrular.", "Slaytta yok (ek bilgi); header'da tutulur."],
    ["Public Key", "Herkesle paylaşılabilen açık anahtar (adres/doğrulama).", "ALI1234 satış adresi.", "Public ≠ private; public paylaşılır."],
    ["Private Key", "Yalnız sahibinde olan, harcama/imza izni veren gizli anahtar.", "AYSE321 gizli anahtarı.", "Kaybı = para kaybı (geri dönüşü yok)."],
    ["Dijital İmza", "Private key ile imzalama, public key ile doğrulama.", "İşlemi gerçekten sahibinin yaptığını ispatlar.", "İmza içeriği gizlemez; şifreleme gizler (ek bilgi)."],
    ["Wallet (Cüzdan)", "Public/private key tutup blockchain ile etkileşen program.", "Ledger Nano S.", "Cüzdan parayı değil ANAHTARI tutar."],
    ["Akıllı Sözleşme", "Koşul sağlanınca otomatik yürüyen sözleşme.", "Para gelince garaj kilidi açılır.", "Kod ne diyorsa o olur; hatası kolay düzeltilemez."],
    ["Token", "Mevcut bir blockchain üzerinde çıkarılan varlık/birim.", "ICO'da dağıtılan token.", "Token ≠ Coin; token başka zincire yaslanır."],
    ["Coin", "Kendi blok zincirine sahip kripto para.", "Bitcoin, Ether.", "Coin = kendi ağı; token = başka ağ üstünde."],
    ["Fork (Çatallaşma)", "Zincirin veri yolunun ayrılması.", "Bitcoin Gold (hard fork).", "Soft=uyumlu/küçük, Hard=uyumsuz/kalıcı."],
    ["Gas", "Ethereum'da akıllı sözleşme çalıştırma ücreti.", "İşlem karmaşıksa gas artar.", "Slaytta yok (ek bilgi); işlem ücreti gibi düşün."],
    ["Validator", "PoS'ta blok doğrulayan, stake yatırmış kişi.", "Ethereum 2.0 validatörü.", "Validatör (PoS) ≠ madenci (PoW) — ek bilgi."],
    ["ICO", "Kendi token'ını satarak fon toplama etkinliği.", "Bitcoin/Ether karşılığı token satışı.", "ICO'da fiyat dayanağı yoktur; sahte token riski."],
    ["Halving", "Madencilik ödülünün ~4 yılda bir yarıya inmesi.", "Bitcoin ödülü periyodik düşer.", "Arzı sınırlar; enflasyonu yavaşlatır."]
  ];
  const cc = $("#cheat-cards");
  cc.innerHTML = cheats.map(([t, d, ex, cf]) => `
    <div class="cheat">
      <div class="term">${t}</div>
      <div class="def">${d}</div>
      <div class="mini"><b>Örnek:</b> ${ex}</div>
      <div class="mini"><b>Karıştırma:</b> ${cf}</div>
    </div>`).join("");

  /* =========================================================
     QUIZ DATA (yalnızca slayt içeriği)
     type: mc | tf | fill
  ========================================================= */
  const QUIZ = [
    { type: "mc", diff: "easy", q: "Blockchain'in 3 temel teknolojisi hangisidir?",
      opts: ["Kriptografi, P2P, Konsensüs", "SQL, HTTP, TCP", "Bulut, Yapay Zekâ, IoT", "Madencilik, Banka, Aracı"],
      a: 0,
      why: ["Hafta 2'de birebir: Kriptografi (şifreli saklama) + P2P (kopya herkeste) + Konsensüs (çoğunluk onayı)."],
      ex: { 1: "Bunlar genel ağ protokolleri, blockchain'in tanımı değil.", 2: "Farklı teknolojiler; blockchain'in 3 temeli değil.", 3: "Blockchain aracıyı KALDIRIR, temel teknolojisi değil." } },

    { type: "mc", diff: "easy", q: "Zincirdeki ilk bloğa ne ad verilir?",
      opts: ["Genesis", "Origin", "Master", "Root"], a: 0,
      why: ["Hafta 2: ağdaki ilk bloğa 'Genesis' denir."],
      ex: { 1: "Slaytta geçmez.", 2: "Slaytta geçmez.", 3: "Merkle 'root' farklı bir kavram (ek bilgi)." } },

    { type: "tf", diff: "medium", q: "Hash tek yönlüdür; hash değerinden orijinal veriye geri dönülemez.",
      a: true,
      why: ["Doğru. Hash tek yönlü (one-way) bir özettir; şifrelemenin aksine geri açılamaz."],
      ex: {} },

    { type: "mc", diff: "medium", q: "Nonce nedir?",
      opts: ["Aynı veriden farklı hash almak için eklenen rastgele sayı", "Bloğun para ödülü",
             "Ağdaki bilgisayar", "İlk blok"], a: 0,
      why: ["Hafta 5: aynı veriden farklı bir hash elde etmek için eklenen rastgele sayıdır."],
      ex: { 1: "Ödül 'işin ödülü' kavramı, nonce değil.", 2: "O 'node'.", 3: "O 'Genesis'." } },

    { type: "mc", diff: "easy", q: "Proof of Work'ü en iyi tanımlayan ifade?",
      opts: ["Bloğu en kısa sürede çözecek kişinin seçilmesi", "En çok coin yatıranın seçilmesi",
             "Rastgele seçim", "Bankanın onayı"], a: 0,
      why: ["Hafta 5 slaytı birebir: binlerce kişi içinden bloğu en kısa sürede elde edecek kişinin seçilmesi."],
      ex: { 1: "Bu PoS mantığı (ek bilgi), slayttaki PoW değil.", 2: "PoW rastgele değil, işlem gücüne dayanır.", 3: "Blockchain'de merkezi banka onayı yoktur." } },

    { type: "mc", diff: "medium", q: "Soft fork ile hard fork farkı nedir?",
      opts: ["Soft geriye uyumlu, hard geriye uyumsuz/kalıcı",
             "Soft geriye uyumsuz, hard uyumlu",
             "İkisi de geriye uyumlu",
             "İkisi de para birimi türü"], a: 0,
      why: ["Hafta 6: soft fork geriye uyumlu/küçük güncelleme; hard fork geriye uyumsuz, ayrışma kalıcıdır (örn. Bitcoin Gold)."],
      ex: { 1: "Tam tersi.", 2: "Hard fork uyumlu DEĞİLDİR.", 3: "Fork bir güncelleme/ayrışma olayıdır, para türü değil." } },

    { type: "mc", diff: "easy", q: "Soğuk (cold) cüzdanın temel özelliği?",
      opts: ["Çevrimdışıdır, uzun vade/güvenlik için idealdir", "7/24 internete bağlıdır",
             "Sadece mobilde çalışır", "Private key tutmaz"], a: 0,
      why: ["Hafta 6: soğuk depo coin'lerin çevrimdışı tutulmasıdır; hacker erişemez, uzun vade için en güvenli."],
      ex: { 1: "O sıcak (hot) cüzdandır.", 2: "Donanım/kağıt cüzdanlar da soğuktur.", 3: "Tüm cüzdanlar anahtar tutar." } },

    { type: "fill", diff: "medium", q: "Kripto para cüzdanı, parayı değil ______ tutar (iki anahtar türünü genel adıyla yaz).",
      a: ["anahtar", "key", "public ve private key", "anahtarları", "private key", "özel anahtar"],
      why: ["Cüzdan public/private KEY (anahtar) depolar, parayı değil. 'anahtar' içeren cevaplar doğru kabul edilir."],
      ex: {} },

    { type: "mc", diff: "medium", q: "Hangi platform akıllı sözleşmeler konusunda etkili olarak gösterilir?",
      opts: ["Ethereum", "Bitcoin", "Ripple", "Bittrex"], a: 0,
      why: ["Hafta 3: Ethereum akıllı sözleşmelerde etkili; para birimi Ether."],
      ex: { 1: "Bitcoin para odaklıdır, akıllı sözleşmede sınırlıdır.", 2: "Ripple uluslararası transfere odaklı.", 3: "Bittrex bir borsadır, platform değil." } },

    { type: "tf", diff: "medium", q: "DLT ile blockchain aynı şeydir.",
      a: false,
      why: ["Yanlış. Blockchain, verisini zincirlenmiş bloklarla tutan bir DLT TÜRÜDÜR; her DLT zincir yapısında değildir (örn. Corda)."],
      ex: {} },

    { type: "mc", diff: "hard", q: "'Blockchain tamamen (yüzde yüz) değiştirilemezdir' ifadesi için doğru olan?",
      opts: ["Yanlış; pratikte çok zordur ama mutlak değildir",
             "Tamamen doğru, asla değiştirilemez",
             "Sadece private blockchain'de doğru",
             "Sadece Genesis bloğu değişebilir"], a: 0,
      why: ["Blok hash'leri zincirlendiği için değiştirmek çok zordur (tamper-resistant) ama çoğunluk gücüyle teorik olarak mümkündür → 'tamamen' demek yanlıştır."],
      ex: { 1: "'Asla/tamamen' mutlak ifadeleri tuzaktır.", 2: "Mutlak değiştirilemezlik türle ilgili değildir.", 3: "Genesis özellikle değişmez; ifade hatalı." } },

    { type: "mc", diff: "easy", q: "Bitcoin'i kuran ve kimliği bilinmeyen kişi/takma ad?",
      opts: ["Satoshi Nakamoto", "Vitalik Buterin", "Elon Musk", "Charles Babbage"], a: 0,
      why: ["Hafta 4: Bitcoin sistemini Satoshi Nakamoto kurdu; kim olduğu hâlâ bilinmiyor."],
      ex: { 1: "Vitalik Ethereum ile anılır (slaytta yok).", 2: "İlgisiz.", 3: "İlgisiz." } },

    { type: "mc", diff: "medium", q: "Public blockchain ağında işlemler için doğru olan?",
      opts: ["Tüm kullanıcılar görebilir; kullanıcı anonim profil kullanabilir",
             "Sadece tek kuruluş görür", "Hiç kimse göremez", "Sadece bankalar onaylar"], a: 0,
      why: ["Hafta 2: Public ağda her işlem tüm kullanıcılarca görülür, ama kullanıcı dilerse anonim profil kullanır."],
      ex: { 1: "O private ağ.", 2: "Public'te işlemler şeffaftır.", 3: "Merkezi banka onayı yoktur." } },

    { type: "fill", diff: "easy", q: "Bitcoin'de bir blok yaklaşık kaç dakikada bir eklenir? (sadece sayı)",
      a: ["10", "10 dakika", "on"],
      why: ["Hafta 5: Bitcoin sisteminde her blok ~10 dakikada bir diğerine eklenir."],
      ex: {} },

    { type: "mc", diff: "medium", q: "ICO'nun açılımı ve amacı?",
      opts: ["Initial Coin Offering — kendi token'ını satarak fon toplama",
             "International Crypto Organization — düzenleyici kurum",
             "Internal Cash Operation — banka işlemi",
             "Initial Chain Option — fork türü"], a: 0,
      why: ["Hafta 7: ICO = Initial Coin Offering; şirket kendi kripto parasını/token'ını satarak (crowdsale) fon toplar."],
      ex: { 1: "Düzenleyici kurum değildir; tam tersine düzenleme eksiktir.", 2: "Banka işlemi değil.", 3: "Fork türü değil." } },

    { type: "tf", diff: "hard", q: "Public key herkesle paylaşılabilir, private key ise yalnız sahibinde kalmalıdır.",
      a: true,
      why: ["Doğru. Public key açık/herkese; private(secret) key gizli ve harcama/imza yetkisi verir. Private key kaybı = para kaybı."],
      ex: {} },

    { type: "mc", diff: "hard", q: "BDDK'nın 6493 sayılı kanunu kripto para açısından neden sorunludur?",
      opts: ["İhraç edenin karşılık fonunu sabit tutmasını ister; bu Bitcoin yapısına aykırıdır",
             "Bitcoin'i resmî para ilan eder",
             "Madenciliği zorunlu kılar",
             "Tüm bankaları kapatır"], a: 0,
      why: ["Hafta 8: 6493 sayılı kanun 'elektronik para'yı tanımlasa da karşılık fonunun sabit tutulmasını zorunlu kılar; merkezsiz/karşılıksız Bitcoin buna aykırıdır."],
      ex: { 1: "Tam tersi; tanımıyor.", 2: "Madencilikle ilgili değil.", 3: "Saçma seçenek." } },

    { type: "mc", diff: "medium", q: "Bir veride tek bir karakter değişirse hash değerine ne olur?",
      opts: ["Tüm hash değeri tamamen değişir", "Hash hiç değişmez",
             "Sadece son hanesi değişir", "Hash silinir"], a: 0,
      why: ["Hafta 5: kriptografik hash'te verideki tek noktanın değişmesi komple hash değerini değiştirir → veri bütünlüğü."],
      ex: { 1: "Değişir; bütünlük buna dayanır.", 2: "Kısmi değil, tamamen değişir.", 3: "Silinmez, değişir." } }
  ];

  let quizState = [];
  const quizArea = $("#quiz-area"), scorebar = $("#quiz-scorebar");

  function shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function renderQuiz(randomize) {
    quizState = (randomize ? shuffle(QUIZ) : QUIZ).map(q => ({ ...q, picked: null }));
    quizArea.innerHTML = quizState.map((q, i) => {
      const meta = `<div class="q-meta diff-${q.diff}">Soru ${i + 1} · ${q.diff.toUpperCase()} · ${q.type.toUpperCase()}</div>`;
      let body = "";
      if (q.type === "mc") {
        body = q.opts.map((o, k) => `
          <label class="opt" data-q="${i}" data-k="${k}">
            <input type="radio" name="q${i}" value="${k}"> ${o}
          </label>`).join("");
      } else if (q.type === "tf") {
        body = [["Doğru", "true"], ["Yanlış", "false"]].map(([lbl, v]) => `
          <label class="opt" data-q="${i}" data-k="${v}">
            <input type="radio" name="q${i}" value="${v}"> ${lbl}
          </label>`).join("");
      } else if (q.type === "fill") {
        body = `<input class="fill-input" data-q="${i}" placeholder="Cevabını yaz…">`;
      }
      return `<div class="quiz-q" id="qq${i}">${meta}
        <div class="q-text">${q.q}</div>${body}
        <div class="explain" id="exp${i}"></div></div>`;
    }).join("");

    $$(".opt", quizArea).forEach(opt => {
      opt.addEventListener("click", () => {
        const qi = +opt.dataset.q;
        $$(`.opt[data-q="${qi}"]`, quizArea).forEach(o => o.classList.remove("sel"));
        opt.classList.add("sel");
        const inp = $("input", opt); if (inp) inp.checked = true;
      });
    });
    scorebar.classList.remove("hidden");
    $("#quiz-score").textContent = "Puan: –";
    $("#quiz-status").textContent = `${quizState.length} soru yüklendi.`;
    quizArea.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function checkQuiz() {
    let correct = 0;
    quizState.forEach((q, i) => {
      const exp = $("#exp" + i);
      let isCorrect = false, picked;
      if (q.type === "mc") {
        const sel = $(`input[name="q${i}"]:checked`, quizArea);
        picked = sel ? +sel.value : null;
        isCorrect = picked === q.a;
        $$(`.opt[data-q="${i}"]`, quizArea).forEach(o => {
          const k = +o.dataset.k;
          o.classList.remove("sel");
          if (k === q.a) o.classList.add("correct");
          else if (k === picked) o.classList.add("wrong");
        });
      } else if (q.type === "tf") {
        const sel = $(`input[name="q${i}"]:checked`, quizArea);
        picked = sel ? sel.value === "true" : null;
        isCorrect = picked === q.a;
        $$(`.opt[data-q="${i}"]`, quizArea).forEach(o => {
          const v = o.dataset.k === "true";
          if (v === q.a) o.classList.add("correct");
          else if (picked !== null && v === picked) o.classList.add("wrong");
        });
      } else if (q.type === "fill") {
        const inp = $(`.fill-input[data-q="${i}"]`, quizArea);
        const val = (inp.value || "").trim().toLowerCase();
        isCorrect = q.a.some(ans => val && (val.includes(ans.toLowerCase()) || ans.toLowerCase().includes(val) && val.length > 1));
        inp.style.borderColor = isCorrect ? "var(--ornek)" : "var(--onemli)";
      }
      if (isCorrect) correct++;
      let html = `<div class="why-c">✔ Doğru cevap: ${formatAnswer(q)}</div><div>${q.why[0]}</div>`;
      if (q.type === "mc" && picked !== null && picked !== q.a && q.ex[picked]) {
        html += `<div class="why-w">✗ Seçtiğin yanlış çünkü: ${q.ex[picked]}</div>`;
      }
      exp.innerHTML = html; exp.classList.add("show");
    });
    const pct = Math.round(correct / quizState.length * 100);
    $("#quiz-score").textContent = `Puan: ${correct}/${quizState.length} (%${pct})`;
  }

  function formatAnswer(q) {
    if (q.type === "mc") return q.opts[q.a];
    if (q.type === "tf") return q.a ? "Doğru" : "Yanlış";
    if (q.type === "fill") return q.a[0];
    return "";
  }

  $("#quiz-start").addEventListener("click", () => renderQuiz(false));
  $("#quiz-shuffle").addEventListener("click", () => renderQuiz(true));
  $("#quiz-retry").addEventListener("click", () => renderQuiz(true));
  $("#quiz-check").addEventListener("click", checkQuiz);

  /* =========================================================
     FLASHCARDS
  ========================================================= */
  const FLASH = [
    ["Blockchain nedir?", "Şifreli, dağıtık, zincirlenmiş bloklardan oluşan, merkeze bağlı olmayan kayıt defteri / veri tabanı.", "Tanım"],
    ["Blockchain'in 3 temel teknolojisi?", "Kriptografi + P2P + Konsensüs.", "Temel"],
    ["Hash nedir?", "Veriyi sabit boyutlu, tek yönlü bir özete çeviren fonksiyon; veri değişirse hash tamamen değişir.", "Kriptografi"],
    ["Nonce nedir?", "Aynı veriden farklı bir hash elde etmek için eklenen rastgele sayı.", "Madencilik"],
    ["Madencilik (mining) nedir?", "İşlem gücüyle doğru hash/nonce'ı bulup blok ekleme ve karşılığında kripto para kazanma.", "Madencilik"],
    ["Proof of Work nedir?", "Bloğu en kısa sürede çözecek (uygun hash'i bulacak) kişinin seçilmesi.", "Konsensüs"],
    ["Genesis blok nedir?", "Zincirdeki ilk blok.", "Yapı"],
    ["Soft fork vs Hard fork?", "Soft = geriye uyumlu, küçük güncelleme. Hard = geriye uyumsuz, kalıcı ayrışma (örn. Bitcoin Gold).", "Fork"],
    ["Public key vs Private key?", "Public = herkese açık (adres/doğrulama). Private = yalnız sahibinde (imza/harcama). Private kaybı = para kaybı.", "Kriptografi"],
    ["Sıcak vs Soğuk cüzdan?", "Sıcak (hot) = online, pratik ama riskli. Soğuk (cold) = offline, güvenli, uzun vade için ideal.", "Cüzdan"],
    ["Akıllı sözleşme nedir?", "Önceden belirlenmiş koşullar sağlanınca eylemlerin otomatik gerçekleştiği sözleşme.", "Smart Contract"],
    ["DLT nedir?", "Dağıtık defter teknolojisi; verinin farklı merkezlerde dağıtık tutulması. Blockchain bir DLT türüdür.", "Temel"],
    ["ICO nedir?", "Initial Coin Offering: şirketin kendi token'ını satarak fon topladığı kitle fonlama etkinliği.", "ICO"],
    ["Bitcoin'i kim kurdu?", "Satoshi Nakamoto (gerçek kimliği bilinmiyor).", "Bitcoin"],
    ["Halving nedir?", "Madencilik ödülünün ~4 yılda bir yarıya inmesi; arzı sınırlar.", "Bitcoin"],
    ["Bitcoin blok süresi?", "Yaklaşık 10 dakika.", "Bitcoin"],
    ["Hangi platform akıllı sözleşmede etkili?", "Ethereum (para birimi Ether).", "Platform"],
    ["Blockchain neden değiştirilemez sayılır?", "Her blok bir öncekinin hash'ini taşır; eski veri değişirse sonraki tüm bloklar bozulur (tamper-resistant). Ama %100 mutlak değil.", "Yapı"],
    ["Coin vs Token?", "Coin = kendi blok zincirine sahip (BTC, ETH). Token = başka bir zincir üzerinde çıkar.", "Para"],
    ["Konsensüs nedir?", "Merkezi otorite olmadan node'ların bir bloğun geçerliliğinde uzlaşması.", "Konsensüs"]
  ];

  let fcIndex = 0;
  const fcState = LS.get("bc-flash", {}); // {idx: 'know'|'again'}
  const fcArea = $("#fc-area");

  function buildFlashcards() {
    renderCard();
    updateFcStats();
  }
  function renderCard() {
    const [q, a, tag] = FLASH[fcIndex];
    const status = fcState[fcIndex];
    fcArea.innerHTML = `
      <div class="flashcard" id="thecard">
        <div class="fc-inner">
          <div class="fc-face fc-front">
            <div><div class="fc-tag">${tag}</div><div class="fc-q">${q}</div>
            <div class="muted" style="margin-top:10px">(çevirmek için tıkla)</div>
            ${status ? `<div class="fc-meta" style="margin-top:8px">Durum: ${status === "know" ? "✔ Biliyorum" : "↻ Tekrar"}</div>` : ""}
            </div>
          </div>
          <div class="fc-face fc-back">
            <div><div class="fc-tag">${tag}</div><div class="fc-a">${a}</div></div>
          </div>
        </div>
      </div>
      <div class="fc-actions">
        <button class="btn know" id="fc-know">✔ Biliyorum</button>
        <button class="btn again" id="fc-again">↻ Tekrar Etmeliyim</button>
      </div>`;
    $("#thecard").addEventListener("click", () => $("#thecard").classList.toggle("flipped"));
    $("#fc-know").addEventListener("click", () => mark("know"));
    $("#fc-again").addEventListener("click", () => mark("again"));
    $("#fc-counter").textContent = `${fcIndex + 1} / ${FLASH.length}`;
  }
  function mark(s) {
    fcState[fcIndex] = s; LS.set("bc-flash", fcState);
    updateFcStats();
    next();
  }
  function next() { fcIndex = (fcIndex + 1) % FLASH.length; renderCard(); }
  function prev() { fcIndex = (fcIndex - 1 + FLASH.length) % FLASH.length; renderCard(); }
  function updateFcStats() {
    const vals = Object.values(fcState);
    const know = vals.filter(v => v === "know").length;
    const again = vals.filter(v => v === "again").length;
    $("#fc-stats").textContent = `✔ Biliyorum: ${know} · ↻ Tekrar: ${again}`;
  }
  $("#fc-next").addEventListener("click", next);
  $("#fc-prev").addEventListener("click", prev);
  $("#fc-reset-deck").addEventListener("click", () => {
    LS.set("bc-flash", {}); for (const k in fcState) delete fcState[k];
    fcIndex = 0; buildFlashcards();
  });
  buildFlashcards();

  // expose for reset button
  window.buildFlashcards = buildFlashcards;
})();

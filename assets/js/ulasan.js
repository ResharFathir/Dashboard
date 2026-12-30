const $ = id => document.getElementById(id);
const charts = {};
let data = [];
const PROVINSI = {
    AL: 'Alabama',
    AK: 'Alaska',
    AZ: 'Arizona',
    AR: 'Arkansas',
    CA: 'California',
    CO: 'Colorado',
    CT: 'Connecticut',
    DE: 'Delaware',
    DC: 'District of Columbia',
    FL: 'Florida',
    GA: 'Georgia',
    HI: 'Hawaii',
    ID: 'Idaho',
    IL: 'Illinois',
    IN: 'Indiana',
    IA: 'Iowa',
    KS: 'Kansas',
    KY: 'Kentucky',
    LA: 'Louisiana',
    ME: 'Maine',
    MD: 'Maryland',
    MA: 'Massachusetts',
    MI: 'Michigan',
    MN: 'Minnesota',
    MS: 'Mississippi',
    MO: 'Missouri',
    MT: 'Montana',
    NE: 'Nebraska',
    NV: 'Nevada',
    NH: 'New Hampshire',
    NJ: 'New Jersey',
    NM: 'New Mexico',
    NY: 'New York',
    NC: 'North Carolina',
    ND: 'North Dakota',
    OH: 'Ohio',
    OK: 'Oklahoma',
    OR: 'Oregon',
    PA: 'Pennsylvania',
    RI: 'Rhode Island',
    SC: 'South Carolina',
    SD: 'South Dakota',
    TN: 'Tennessee',
    TX: 'Texas',
    UT: 'Utah',
    VT: 'Vermont',
    VA: 'Virginia',
    WA: 'Washington',
    WV: 'West Virginia',
    WI: 'Wisconsin',
    WY: 'Wyoming',
};

function gambar(id, opsi) {
    charts[id]?.destroy();
    charts[id] = new ApexCharts($(id), opsi);
    charts[id].render();
}

function batang(id, labels, values, nama, colors, horizontal = false) {
    gambar(id, {
        chart: { type: 'bar', height: 320, toolbar: { show: false } },
        series: [{ name: nama, data: values }],
        xaxis: { categories: labels },
        plotOptions: { bar: { horizontal, distributed: true, borderRadius: 6 } },
        dataLabels: { enabled: false },
        legend: { show: false },
        colors
    });
}

const tahunDari = r => String(r['reviews.date']).slice(0, 4);
const rerata = v => Number((v.reduce((a, b) => a + b, 0) / v.length).toFixed(2));

// kelompokkan rating berdasarkan kunci; nilai kosong dilewati
function kelompok(d, kunci) {
    const g = new Map();
    d.forEach(r => {
        const k = String(kunci(r) ?? '').trim();
        if (!k) return;
        if (!g.has(k)) g.set(k, []);
        g.get(k).push(Number(r['reviews.rating']));
    });
    return g;
}
const teratas = (g, hitung, n = 10) => [...g].map(([k, v]) => [k, hitung(v)]).sort((a, b) => b[1] - a[1]).slice(0, n);

function grain(d, warna) {
    const jml = v => v.length;
    const plot = (id, x, nama, mendatar = false) => batang(id, x.map(i => i[0]), x.map(i => i[1]), nama, warna, mendatar);

    plot('cKota', teratas(kelompok(d, r => `${r.city}, ${r.province}`), jml), 'Jumlah ulasan', true);
    plot('cJmlProv', teratas(kelompok(d, r => r.province), jml, 100), 'Jumlah ulasan');

    const bulan = kelompok(d, r => String(r['reviews.date']).slice(5, 7));
    plot('cBulan', ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
        .map((n, i) => [n, bulan.get(String(i + 1).padStart(2, '0'))?.length || 0]), 'Jumlah ulasan');

    const tgl = kelompok(d, r => String(r['reviews.date']).slice(8, 10));
    plot('cTanggal', Array.from({ length: 31 }, (_, i) => [String(i + 1), tgl.get(String(i + 1).padStart(2, '0'))?.length || 0]), 'Jumlah ulasan');

    plot('cRatingTahun', [...kelompok(d, tahunDari)].sort().map(([k, v]) => [k, rerata(v)]), 'Rata-rata rating');

    const hotel = kelompok(d, r => r.name);
    plot('cRatingHotel', teratas(new Map([...hotel].filter(([, v]) => v.length >= 5)), rerata), 'Rata-rata rating', true);

    plot('cAsalKota', teratas(kelompok(d, r => r['reviews.userCity']), jml), 'Jumlah ulasan', true);
    plot('cAsalProv', teratas(kelompok(d, r => r['reviews.userProvince']), jml), 'Jumlah ulasan', true);

    rekap(d);
}

function rekap(d) {
    const cari = $('cari').value.toLowerCase();
    const g = kelompok(d, r => [r.name, r.province, tahunDari(r)].join('|'));
    $('rekap').replaceChildren(...[...g].filter(([k]) => k.split('|')[0].toLowerCase().includes(cari))
        .sort((a, b) => b[1].length - a[1].length)
        .map(([k, v]) => {
            const tr = document.createElement('tr');
            [...k.split('|'), v.length, rerata(v).toFixed(2)].forEach(x => tr.insertCell().textContent = x);
            return tr;
        }));
}

function tampilkan() {
    const p = $('prov').value;
    const y = $('thn').value;
    const d = data.filter(r => (!p || r.province === p) && (!y || tahunDari(r) === y));
    const nilai = r => Number(r['reviews.rating']);
    const warna = ['#2563eb', '#7c3aed', '#0891b2', '#059669', '#d97706', '#db2777'];

    $('info').textContent = d.length + ' baris ditampilkan.';
    $('total').textContent = d.length;
    $('hotel').textContent = new Set(d.map(r => r.id)).size;
    $('avg').textContent = (d.reduce((s, r) => s + nilai(r), 0) / d.length).toFixed(2);

    const jumlah = [1, 2, 3, 4, 5].map(b => d.filter(r => nilai(r) === b).length);
    batang('cRating', ['1 ★', '2 ★', '3 ★', '4 ★', '5 ★'], jumlah, 'Jumlah ulasan',
        ['#dc2626', '#f97316', '#eab308', '#65a30d', '#16a34a']);

    gambar('cSentimen', {
        chart: { type: 'donut', height: 320 },
        series: [jumlah[3] + jumlah[4], jumlah[2], jumlah[0] + jumlah[1]],
        labels: ['Positif (4-5)', 'Netral (3)', 'Negatif (1-2)'],
        colors: ['#16a34a', '#eab308', '#dc2626'],
        legend: { position: 'bottom' }
    });

    const tahun = {}, hotel = {}, prov = {};
    d.forEach(r => {
        const t = String(r['reviews.date']).slice(0, 4);
        tahun[t] = (tahun[t] || 0) + 1;
        hotel[r.name] = (hotel[r.name] || 0) + 1;
        (prov[r.province] ||= []).push(nilai(r));
    });

    const th = Object.keys(tahun).sort();
    gambar('cTahun', {
        chart: { type: 'area', height: 320, toolbar: { show: false } },
        series: [{ name: 'Jumlah ulasan', data: th.map(t => tahun[t]) }],
        xaxis: { categories: th },
        dataLabels: { enabled: false },
        stroke: { curve: 'smooth' },
        colors: ['#2563eb']
    });

    const rata = Object.entries(prov).filter(([, v]) => v.length >= 20)
        .map(([k, v]) => [k, Number((v.reduce((a, b) => a + b, 0) / v.length).toFixed(2))])
        .sort((a, b) => b[1] - a[1]).slice(0, 10);
    batang('cProv', rata.map(x => x[0]), rata.map(x => x[1]), 'Rata-rata rating', warna);

    const top = Object.entries(hotel).sort((a, b) => b[1] - a[1]).slice(0, 10);
    batang('cHotel', top.map(x => x[0]), top.map(x => x[1]), 'Jumlah ulasan', warna, true);

    grain(d, warna);

    const baru = [...d].sort((a, b) => String(b['reviews.date']).localeCompare(String(a['reviews.date']))).slice(0, 20);
    $('tbody').replaceChildren(...baru.map(r => {
        const tr = document.createElement('tr');
        const n = Math.round(nilai(r));
        [String(r['reviews.date']).slice(0, 10), r.name, '★'.repeat(n) + '☆'.repeat(5 - n), r['reviews.title'] || '-']
            .forEach(v => tr.insertCell().textContent = v);
        tr.cells[2].className = 'text-warning text-nowrap';
        return tr;
    }));
}

$('file').addEventListener('change', async e => {
    const f = e.target.files[0];
    if (!f) return;
    $('info').textContent = 'Membaca file...';
    try {
        const wb = XLSX.read(await f.arrayBuffer());
        data = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
        const prov = [...new Set(data.map(r => r.province))].sort();
        $('prov').replaceChildren(new Option('Semua provinsi', ''), ...prov.map(p => new Option(PROVINSI[p] ? `${p} (${PROVINSI[p]})` : p, p)));
        const thn = [...new Set(data.map(tahunDari))].sort().reverse();
        $('thn').replaceChildren(new Option('Semua tahun', ''), ...thn.map(t => new Option(t, t)));
        tampilkan();
    } catch (err) {
        $('info').textContent = 'Gagal: ' + err.message;
        console.error(err);
    }
});

$('prov').addEventListener('change', tampilkan);
$('thn').addEventListener('change', tampilkan);
$('cari').addEventListener('input', () => {
    const p = $('prov').value, y = $('thn').value;
    rekap(data.filter(r => (!p || r.province === p) && (!y || tahunDari(r) === y)));
});
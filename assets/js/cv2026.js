// cv2026.js — interaksi halaman CV: menu, bagikan, unduh PDF, animasi masuk.
// Tanpa jQuery/Bootstrap, cukup 3 kB dan berjalan setelah DOM siap (atribut defer).
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* Menu mobile ------------------------------------------------------- */
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('site-nav');

    if (toggle && nav) {
        toggle.addEventListener('click', function (e) {
            e.stopPropagation();
            var open = nav.classList.toggle('open');
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });

        document.addEventListener('click', function (e) {
            if (nav.classList.contains('open') && !nav.contains(e.target)) {
                nav.classList.remove('open');
                toggle.setAttribute('aria-expanded', 'false');
            }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && nav.classList.contains('open')) {
                nav.classList.remove('open');
                toggle.setAttribute('aria-expanded', 'false');
                toggle.focus();
            }
        });
    }

    /* Garis bawah header muncul setelah halaman digulir ------------------ */
    var header = document.querySelector('.site-header');

    if (header) {
        var syncHeader = function () {
            header.classList.toggle('is-stuck', window.scrollY > 8);
        };
        syncHeader();
        window.addEventListener('scroll', syncHeader, { passive: true });
    }

    /* Progress halaman dan tombol kembali ke atas ---------------------- */
    var progress = document.querySelector('.scroll-progress span');
    var backToTop = document.querySelector('.back-to-top');

    function syncScrollTools() {
        var scrollable = document.documentElement.scrollHeight - window.innerHeight;
        var percentage = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;

        if (progress) {
            progress.style.width = percentage + '%';
        }

        if (backToTop) {
            backToTop.classList.toggle('is-visible', window.scrollY > 520);
        }
    }

    syncScrollTools();
    window.addEventListener('scroll', syncScrollTools, { passive: true });

    if (backToTop) {
        backToTop.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        });
    }

    var skillStorageKey = 'cv2026.skillLevels.v2';

    function readStoredSkillLevels() {
        try {
            return JSON.parse(localStorage.getItem(skillStorageKey)) || {};
        } catch (e) {
            return {};
        }
    }

    function saveStoredSkillLevels(levels) {
        try {
            localStorage.setItem(skillStorageKey, JSON.stringify(levels));
        } catch (e) {
            /* localStorage bisa tidak tersedia pada mode privat; abaikan. */
        }
    }

    function normalizeLevel(level) {
        var numericLevel = Number(level);

        return Math.max(0, Math.min(100, Number.isFinite(numericLevel) ? numericLevel : 0));
    }

    /* Persentase skill: ubah data-level atau geser kontrol, bar dan angka ikut. */
    function syncSkillLevels() {
        var storedLevels = readStoredSkillLevels();

        document.querySelectorAll('.skill-bar[data-level]').forEach(function (skill) {
            var skillId = skill.dataset.skillId;
            var storedLevel = skillId ? storedLevels[skillId] : null;
            var level = normalizeLevel(storedLevel != null ? storedLevel : skill.dataset.level);
            var percentage = level + '%';
            var value = skill.querySelector('.skill-bar-top strong');
            var control = skillId ? document.querySelector('[data-skill-target="' + skillId + '"]') : null;

            skill.dataset.level = String(level);
            skill.style.setProperty('--level', percentage);

            if (value) {
                value.textContent = percentage;
            }

            if (control) {
                control.value = String(level);
            }
        });
    }

    syncSkillLevels();
    window.addEventListener('beforeprint', syncSkillLevels);

    var languageStorageKey = 'cv2026.languageLevels.v1';

    function readStoredLanguages() {
        try {
            return JSON.parse(localStorage.getItem(languageStorageKey)) || {};
        } catch (e) {
            return {};
        }
    }

    function saveStoredLanguages(languages) {
        try {
            localStorage.setItem(languageStorageKey, JSON.stringify(languages));
        } catch (e) {
            /* Abaikan bila penyimpanan browser tidak tersedia. */
        }
    }

    function syncLanguages() {
        var storedLanguages = readStoredLanguages();

        document.querySelectorAll('.lang-item[data-language-id]').forEach(function (language) {
            var id = language.dataset.languageId;
            var stored = storedLanguages[id];
            var label = stored ? stored.label : language.dataset.languageLabel;
            var level = normalizeLevel(stored ? stored.level : language.dataset.languageLevel);
            var labelElement = language.querySelector('.lang-level');
            var meter = language.querySelector('.meter span');
            var control = document.querySelector('[data-language-target="' + id + '"]');

            language.dataset.languageLabel = label;
            language.dataset.languageLevel = String(level);
            if (labelElement) {
                labelElement.textContent = label;
            }
            if (meter) {
                meter.style.width = level + '%';
            }
            if (control) {
                control.value = label;
            }
        });
    }

    function getLanguageData() {
        var languages = Array.prototype.map.call(document.querySelectorAll('.lang-item[data-language-id]'), function (language) {
            return {
                name: (language.querySelector('.lang-name') || {}).textContent || '',
                label: language.dataset.languageLabel || '',
                level: normalizeLevel(language.dataset.languageLevel)
            };
        });

        return languages.length ? languages : [
            { name: 'Indonesia', label: 'Native', level: 100 },
            { name: 'Inggris', label: 'Pasif', level: 45 }
        ];
    }

    syncLanguages();

    function loadJsPdf() {
        if (window.jspdf && window.jspdf.jsPDF) {
            return Promise.resolve(window.jspdf.jsPDF);
        }

        return new Promise(function (resolve, reject) {
            var script = document.createElement('script');

            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
            script.async = true;
            script.onload = function () {
                resolve(window.jspdf.jsPDF);
            };
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    function pdfText(doc, text, x, y, maxWidth, lineHeight) {
        var lines = doc.splitTextToSize(text, maxWidth);

        doc.text(lines, x, y);
        return y + (lines.length * lineHeight);
    }

    function addPdfSectionTitle(doc, title, x, y) {
        doc.setTextColor(22, 121, 110);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text(title.toUpperCase(), x, y);
        doc.setDrawColor(22, 121, 110);
        doc.setLineWidth(0.6);
        doc.line(x, y + 2.5, x + 18, y + 2.5);
        return y + 9;
    }

    function addPdfBullet(doc, text, x, y, maxWidth) {
        doc.setTextColor(31, 31, 31);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.6);
        doc.circle(x + 1.2, y - 1.2, 0.8, 'F');
        return pdfText(doc, text, x + 4, y, maxWidth - 4, 4.2) + 1;
    }

    function getSkillData() {
        var skills = Array.prototype.map.call(document.querySelectorAll('.skill-bar[data-level]'), function (skill) {
            var name = skill.querySelector('.skill-bar-top span');

            return {
                name: name ? name.textContent.trim() : '',
                level: normalizeLevel(skill.dataset.level)
            };
        });

        /* Tombol unduh tersedia di setiap halaman. Gunakan data standar saat
           halaman tersebut tidak menampilkan editor keahlian. */
        return skills.length ? skills : [
            { name: 'Entri & validasi data', level: 88 },
            { name: 'Pengarsipan dokumen', level: 86 },
            { name: 'Microsoft Excel', level: 85 },
            { name: 'Quality Control', level: 85 },
            { name: 'Microsoft Word', level: 80 },
            { name: 'Pelayanan operasional', level: 90 },
            { name: 'HTML & CSS dasar', level: 68 }
        ];
    }

    function getProfileImageData() {
        var img = document.querySelector('.hero-photo img');

        if (!img) {
            return Promise.resolve(null);
        }

        return new Promise(function (resolve) {
            var source = new Image();

            source.crossOrigin = 'anonymous';
            source.onload = function () {
                var canvas = document.createElement('canvas');
                var targetRatio = 26 / 32;
                var sourceRatio = source.naturalWidth / source.naturalHeight;
                var cropWidth = source.naturalWidth;
                var cropHeight = source.naturalHeight;
                var offsetX = 0;
                var offsetY = 0;
                var ctx = canvas.getContext('2d');

                if (sourceRatio > targetRatio) {
                    cropWidth = source.naturalHeight * targetRatio;
                    offsetX = (source.naturalWidth - cropWidth) / 2;
                } else {
                    cropHeight = source.naturalWidth / targetRatio;
                    offsetY = Math.max(0, (source.naturalHeight - cropHeight) * 0.35);
                }

                canvas.width = 390;
                canvas.height = 480;
                ctx.drawImage(source, offsetX, offsetY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.92));
            };
            source.onerror = function () {
                resolve(null);
            };
            source.src = img.currentSrc || img.src;
        });
    }

    function generateResumePdf(jsPDF) {
        return getProfileImageData().then(function (profileImage) {
            var doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
            var mainX = 76;
            var mainWidth = 120;
            var y;
            var skills = getSkillData();
            var languages = getLanguageData();

            function sectionTitle(title, x, top, width, light) {
                doc.setTextColor(light ? 191 : 22, light ? 231 : 121, light ? 224 : 110);
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(8.3);
                doc.text(title.toUpperCase(), x, top);
                doc.setDrawColor(light ? 100 : 41, light ? 205 : 173, light ? 189 : 155);
                doc.setLineWidth(.55);
                doc.line(x, top + 2.7, x + width, top + 2.7);
                return top + 9;
            }

            function experience(role, company, period, points) {
                doc.setTextColor(17, 24, 39);
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(10.3);
                doc.text(role, mainX, y);
                doc.setTextColor(22, 121, 110);
                doc.setFontSize(8.2);
                doc.text(period, mainX + mainWidth, y, { align: 'right' });
                y += 5;
                doc.setTextColor(89, 100, 120);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(8.5);
                doc.text(company, mainX, y);
                y += 4.8;
                points.forEach(function (point) {
                    doc.setFillColor(41, 173, 155);
                    doc.circle(mainX + 1.3, y - 1.25, .75, 'F');
                    doc.setTextColor(45, 55, 72);
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(8.15);
                    y = pdfText(doc, point, mainX + 4.2, y, mainWidth - 4.2, 3.85) + .8;
                });
                y += 4;
            }

            /* Header berkerangka: aksen hijau tetap tegas tanpa blok warna berat. */
            doc.setDrawColor(22, 121, 110);
            doc.setLineWidth(.8);
            doc.roundedRect(10, 10, 190, 44, 3, 3, 'S');
            doc.setFillColor(239, 248, 246);
            doc.roundedRect(14, 68, 48, 156, 3, 3, 'F');

            if (profileImage) {
                doc.setFillColor(255, 255, 255);
                doc.setDrawColor(22, 121, 110);
                doc.setLineWidth(.55);
                doc.roundedRect(165, 14, 27, 34, 2.5, 2.5, 'FD');
                doc.addImage(profileImage, 'JPEG', 166.25, 15.25, 24.5, 31.5);
            }

            doc.setTextColor(17, 24, 39);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(21);
            doc.text('Fikri Abdillah Sanubari', 20, 25);
            doc.setTextColor(22, 121, 110);
            doc.setFontSize(9.2);
            doc.text('ADMINISTRASI  ·  QUALITY CONTROL  ·  OPERASIONAL', 20, 34);
            doc.setDrawColor(198, 236, 228);
            doc.setLineWidth(.45);
            doc.line(20, 38, 153, 38);
            doc.setTextColor(89, 100, 120);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.2);
            doc.text('Jakarta Timur  |  +62 878-8886-8060  |  abdillahsanubari@gmail.com', 20, 45);

            y = 82;
            y = sectionTitle('Kontak', 20, y, 36, false);
            doc.setTextColor(54, 65, 84);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.7);
            y = pdfText(doc, 'Jakarta Timur, DKI Jakarta', 20, y, 36, 3.9) + 3;
            y = pdfText(doc, '+62 878-8886-8060', 20, y, 36, 3.9) + 3;
            y = pdfText(doc, 'abdillahsanubari@gmail.com', 20, y, 36, 3.9) + 7;
            y = sectionTitle('Keahlian', 20, y, 36, false);
            skills.forEach(function (skill) {
                doc.setTextColor(17, 24, 39);
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(7.35);
                doc.text(skill.name, 20, y);
                doc.setTextColor(22, 121, 110);
                doc.text(skill.level + '%', 56, y, { align: 'right' });
                doc.setFillColor(213, 231, 227);
                doc.roundedRect(20, y + 2.3, 36, 2.1, 1, 1, 'F');
                doc.setFillColor(41, 173, 155);
                doc.roundedRect(20, y + 2.3, 36 * (skill.level / 100), 2.1, 1, 1, 'F');
                y += 9;
            });
            y += 1;
            y = sectionTitle('Bahasa', 20, y, 36, false);
            doc.setTextColor(54, 65, 84);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.7);
            languages.forEach(function (language, index) {
                doc.text(language.name + '  —  ' + language.label, 20, y + (index * 5));
            });

            y = 72;
            y = sectionTitle('Ringkasan profesional', mainX, y, mainWidth, false);
            doc.setTextColor(54, 65, 84);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            y = pdfText(doc, 'Tenaga administrasi dan quality control dengan pengalaman lebih dari 7 tahun di media cetak, manufaktur otomotif, dan pelayanan kesehatan. Terbiasa menjaga akurasi data, mengikuti SOP, dan berkoordinasi lintas unit dalam pekerjaan operasional harian.', mainX, y, mainWidth, 4.55) + 3;
            y = sectionTitle('Pengalaman kerja', mainX, y, mainWidth, false);
            experience('Operator Pelayanan Operasional', 'RSUP Persahabatan · Jakarta Timur', '2021 — 2026', [
                'Melayani pasien dan pengunjung sesuai SOP, termasuk pengarahan alur layanan dan penanganan keluhan awal.',
                'Mendukung administrasi pendaftaran, pemeriksaan kelengkapan, dan pengarsipan berkas pasien.',
                'Berkoordinasi dengan unit terkait agar layanan tetap tertib pada jam sibuk.'
            ]);
            experience('Quality Control', 'PT Yamaha Motor Indonesia', '2018 — 2020', [
                'Melakukan inspeksi hasil produksi mesin berdasarkan standar mutu perusahaan.',
                'Memisahkan produk NG dan menyusun laporan temuan harian untuk tim produksi.',
                'Menerapkan 5S dan disiplin K3 di area kerja.'
            ]);
            experience('Staf Administrasi', 'PT Gramedia Asri Media', '2016 — 2017', [
                'Mengelola pencatatan, penomoran, dan pengarsipan dokumen operasional harian.',
                'Menyusun laporan rutin dengan Microsoft Excel dan Word untuk kebutuhan supervisor.',
                'Menjaga sinkronisasi data stok dan dokumen pengiriman bersama tim terkait.'
            ]);
            y = sectionTitle('Pendidikan', mainX, y, mainWidth, false);
            doc.setTextColor(17, 24, 39);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9.5);
            doc.text('S1 Teknik Informatika · Universitas Esa Unggul', mainX, y);
            doc.setTextColor(22, 121, 110);
            doc.setFontSize(8.2);
            doc.text('2022 — sekarang', mainX + mainWidth, y, { align: 'right' });
            doc.setTextColor(89, 100, 120);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.3);
            doc.text('Jakarta', mainX, y + 5);
            y += 10;
            doc.setTextColor(17, 24, 39);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9.5);
            doc.text('SMK Jurusan Multimedia · SMK Negeri 34 Jakarta', mainX, y);
            doc.setTextColor(22, 121, 110);
            doc.setFontSize(8.2);
            doc.text('2013 — 2016', mainX + mainWidth, y, { align: 'right' });

            doc.save('cv-fikri-abdillah-sanubari.pdf');
        });
    }

    document.querySelectorAll('[data-generate-pdf]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var originalMarkup = btn.innerHTML;

            syncSkillLevels();
            btn.disabled = true;
            btn.textContent = 'Membuat PDF...';

            loadJsPdf().then(function (jsPDF) {
                return generateResumePdf(jsPDF);
            }).catch(function () {
                alert('PDF belum bisa dibuat otomatis. Periksa koneksi internet, lalu coba lagi.');
            }).finally(function () {
                btn.disabled = false;
                btn.innerHTML = originalMarkup;
            });
        });
    });

    document.querySelectorAll('[data-skill-target]').forEach(function (control) {
        control.addEventListener('input', function () {
            var levels = readStoredSkillLevels();
            var skillId = control.dataset.skillTarget;
            var skill = document.querySelector('[data-skill-id="' + skillId + '"]');
            var level = normalizeLevel(control.value);

            levels[skillId] = level;
            saveStoredSkillLevels(levels);

            if (skill) {
                skill.dataset.level = String(level);
            }

            syncSkillLevels();
        });
    });

    document.querySelectorAll('[data-language-target]').forEach(function (control) {
        control.addEventListener('change', function () {
            var languages = readStoredLanguages();
            var selectedOption = control.options[control.selectedIndex];

            languages[control.dataset.languageTarget] = {
                label: selectedOption.value,
                level: normalizeLevel(selectedOption.dataset.level)
            };
            saveStoredLanguages(languages);
            syncLanguages();
        });
    });

    /* "BAGIKAN" -> Web Share API, jatuh ke clipboard bila tidak tersedia -- */
    document.querySelectorAll('.btn-share').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var data = {
                title: document.title,
                text: 'CV Fikri Abdillah Sanubari',
                url: window.location.href
            };

            if (navigator.share) {
                navigator.share(data).catch(function () { /* dibatalkan pengguna */ });
                return;
            }

            if (navigator.clipboard) {
                navigator.clipboard.writeText(window.location.href).then(function () {
                    if (!btn.dataset.originalMarkup) {
                        btn.dataset.originalMarkup = btn.innerHTML;
                    }
                    btn.textContent = 'TAUTAN DISALIN';
                    setTimeout(function () {
                        btn.innerHTML = btn.dataset.originalMarkup;
                    }, 2000);
                });
            }
        });
    });

    /* Animasi muncul saat elemen masuk layar ---------------------------- */
    var revealables = document.querySelectorAll('.reveal');

    if (!revealables.length) {
        return;
    }

    if (reduceMotion || !('IntersectionObserver' in window)) {
        revealables.forEach(function (el) {
            el.classList.add('visible');
        });
        return;
    }

    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });

    revealables.forEach(function (el, i) {
        el.style.transitionDelay = Math.min(i, 5) * 60 + 'ms';
        observer.observe(el);
    });
})();

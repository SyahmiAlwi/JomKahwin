/* Blog posts — copied from the design artifact (BM + EN). */

export type Block = { h?: string; p?: string; ul?: string[]; ol?: string[]; tip?: string; note?: string; link?: { text: string; url: string } };
export type PostText = { title: string; excerpt: string; body: Block[] };
export type Post = { slug: string; cat: string; date: string; mins: number; ms: PostText; en: PostText };
export type Cat = { ms: string; en: string; color: string; soft: string; icon: string };

export const BLOG_CATS: Record<string, Cat> = {
  "nikah": {
    "ms": "Prosedur Nikah",
    "en": "Marriage Procedure",
    "color": "#9C4D63",
    "soft": "#F8E9E4",
    "icon": "file"
  },
  "aturcara": {
    "ms": "Atur Cara",
    "en": "Programme",
    "color": "#6F8A6C",
    "soft": "#E6EEE3",
    "icon": "list"
  },
  "persiapan": {
    "ms": "Persiapan",
    "en": "Planning",
    "color": "#B4687D",
    "soft": "#F3DED8",
    "icon": "check"
  },
  "bajet": {
    "ms": "Bajet",
    "en": "Budget",
    "color": "#86405A",
    "soft": "#F8E9E4",
    "icon": "wallet"
  },
  "vendor": {
    "ms": "Tips Vendor",
    "en": "Vendor Tips",
    "color": "#566F53",
    "soft": "#E6EEE3",
    "icon": "mic"
  }
};

export const BLOG_POSTS: Post[] = [
  {
    "slug": "prosedur-nikah",
    "cat": "nikah",
    "date": "2026-12-04",
    "mins": 5,
    "ms": {
      "title": "Prosedur nikah di Malaysia: 7 langkah dari kursus hingga sijil nikah",
      "excerpt": "Urutan biasa untuk pasangan Islam, dari kursus pra-perkahwinan hingga mendaftar perkahwinan. Syarat terperinci berbeza ikut negeri.",
      "body": [
        {
          "p": "Setiap negeri ada sistem dan borang sendiri, tetapi urutan asasnya hampir sama. Mulakan awal, sekurang-kurangnya beberapa bulan sebelum tarikh akad, supaya ada masa jika ada dokumen yang perlu diulang."
        },
        {
          "h": "1. Kursus pra-perkahwinan Islam"
        },
        {
          "p": "Kedua-dua pasangan menghadiri kursus yang diiktiraf oleh jabatan agama negeri dan menyimpan sijilnya. Sijil ini diminta semasa memohon kebenaran berkahwin."
        },
        {
          "h": "2. Ujian saringan HIV"
        },
        {
          "p": "Pasangan Islam menjalani ujian saringan HIV di klinik kesihatan atau klinik yang diiktiraf, dan keputusannya dilampirkan bersama permohonan. Semak tempoh sah keputusan dengan pejabat agama negeri anda."
        },
        {
          "h": "3. Sediakan dokumen"
        },
        {
          "ul": [
            "Salinan MyKad pengantin lelaki, pengantin perempuan dan wali",
            "Gambar berukuran pasport",
            "Sijil kursus pra-perkahwinan",
            "Keputusan ujian saringan HIV",
            "Dokumen tambahan jika berkenaan, contohnya dokumen penceraian atau sijil kematian pasangan terdahulu"
          ]
        },
        {
          "h": "4. Mohon kebenaran berkahwin"
        },
        {
          "p": "Permohonan dihantar kepada pejabat agama Islam daerah atau melalui sistem dalam talian negeri masing-masing. Jika pasangan dari negeri berlainan, semak sama ada kebenaran berkahwin rentas negeri diperlukan sebelum akad."
        },
        {
          "h": "5. Tetapkan wali, saksi dan jurunikah"
        },
        {
          "p": "Sahkan wali, dua orang saksi dan jurunikah yang bertauliah. Tetapkan tarikh, masa dan tempat akad dengan semua pihak."
        },
        {
          "h": "6. Majlis akad nikah"
        },
        {
          "p": "Bawa dokumen asal, mas kahwin dan surat kebenaran yang telah diluluskan. Selepas akad, borang pendaftaran ditandatangani oleh pihak yang terlibat."
        },
        {
          "h": "7. Daftar perkahwinan dan ambil sijil nikah"
        },
        {
          "p": "Perkahwinan didaftarkan dan sijil serta kad nikah dikeluarkan oleh pejabat agama. Tanya cara dan tempoh pengambilan semasa akad."
        },
        {
          "tip": "Setiap langkah ini sudah ada dalam fasa \"Dokumen & Pendaftaran Nikah\" di Senarai Semak planner the.syinfinity."
        },
        {
          "note": "Artikel ini panduan umum, bukan nasihat rasmi. Syarat, yuran dan borang berbeza ikut negeri; rujuk pejabat agama Islam negeri anda untuk maklumat terkini."
        }
      ]
    },
    "en": {
      "title": "Getting married in Malaysia: 7 steps from course to marriage certificate",
      "excerpt": "The usual order for Muslim couples, from the pre-marriage course to registering the marriage. Exact requirements differ by state.",
      "body": [
        {
          "p": "Every state has its own system and forms, but the basic order is much the same. Start early, at least a few months before the akad, so there is time to redo any document."
        },
        {
          "h": "1. Islamic pre-marriage course"
        },
        {
          "p": "Both partners attend a course recognised by the state religious department and keep the certificate. It is required when applying for marriage permission."
        },
        {
          "h": "2. HIV screening test"
        },
        {
          "p": "Muslim couples take an HIV screening test at a health clinic or approved clinic and attach the result to the application. Check how long the result stays valid with your state religious office."
        },
        {
          "h": "3. Prepare your documents"
        },
        {
          "ul": [
            "MyKad copies for the groom, the bride and the wali",
            "Passport-size photos",
            "Pre-marriage course certificate",
            "HIV screening result",
            "Extra documents where relevant, such as divorce papers or a previous spouse’s death certificate"
          ]
        },
        {
          "h": "4. Apply for marriage permission"
        },
        {
          "p": "Apply at the district Islamic religious office or through your state’s online system. If you are from different states, check whether cross-state permission is needed before the akad."
        },
        {
          "h": "5. Confirm the wali, witnesses and officiant"
        },
        {
          "p": "Confirm the wali, two witnesses and an accredited officiant (jurunikah). Agree the date, time and place of the akad with everyone."
        },
        {
          "h": "6. The akad nikah"
        },
        {
          "p": "Bring original documents, the mas kahwin and the approved permission letter. After the akad, the registration form is signed by those involved."
        },
        {
          "h": "7. Register and collect the certificate"
        },
        {
          "p": "The marriage is registered and the certificate and marriage card are issued by the religious office. Ask how and when to collect them at the akad."
        },
        {
          "tip": "Every step here is already in the \"Documents & Marriage Registration\" phase of the the.syinfinity planner checklist."
        },
        {
          "note": "This article is general guidance, not official advice. Requirements, fees and forms differ by state; check with your state Islamic religious office for current details."
        }
      ]
    }
  },
  {
    "slug": "atur-cara-bersanding",
    "cat": "aturcara",
    "date": "2026-12-04",
    "mins": 4,
    "ms": {
      "title": "Contoh atur cara majlis bersanding, 11 pagi hingga 4 petang",
      "excerpt": "Jadual yang boleh disalin terus, dari ketibaan tetamu hingga majlis bersurai, dengan ruang untuk sesi photobooth.",
      "body": [
        {
          "p": "Atur cara yang jelas membantu emcee, katering, jurugambar dan keluarga bergerak serentak. Ini contoh untuk majlis di dewan dari 11 pagi hingga 4 petang; laraskan ikut adat keluarga anda."
        },
        {
          "ol": [
            "11:00 pagi — Ketibaan tetamu, jamuan bermula, emcee mengalu-alukan tetamu",
            "12:30 tgh — Ketibaan pengantin dengan paluan kompang",
            "12:45 tgh — Persandingan dan upacara merenjis oleh keluarga terdekat",
            "1:15 petang — Sesi photobooth dan bergambar bersama keluarga",
            "2:00 petang — Potong kek dan ucapan terima kasih",
            "4:00 petang — Majlis bersurai"
          ]
        },
        {
          "h": "Tips supaya majlis berjalan lancar"
        },
        {
          "ul": [
            "Jadualkan ketibaan pengantin kira-kira sejam selepas majlis bermula, supaya tetamu awal sempat makan",
            "Letak sesi photobooth sejurus selepas persandingan, ketika tetamu paling ramai",
            "Beri emcee senarai nama VIP dan sebutan nama yang betul seminggu sebelum majlis",
            "Lantik seorang wakil keluarga sebagai orang hubungan untuk semua vendor pada hari majlis"
          ]
        },
        {
          "tip": "Masukkan jadual ini ke tab Atur Cara, dan ia akan muncul sendiri dalam kad jemputan digital anda."
        }
      ]
    },
    "en": {
      "title": "A sample wedding reception programme, 11am to 4pm",
      "excerpt": "A schedule you can copy, from guests arriving to the end of the event, with room for a photobooth session.",
      "body": [
        {
          "p": "A clear programme keeps the emcee, caterer, photographer and family moving together. This sample is for a hall reception from 11am to 4pm; adjust it to your family’s customs."
        },
        {
          "ol": [
            "11:00 am — Guests arrive, lunch begins, the emcee welcomes guests",
            "12:30 pm — The couple arrives with kompang drums",
            "12:45 pm — Bersanding and the merenjis blessing by close family",
            "1:15 pm — Photobooth and family photos",
            "2:00 pm — Cake cutting and thank-you speech",
            "4:00 pm — Event ends"
          ]
        },
        {
          "h": "Tips for a smooth day"
        },
        {
          "ul": [
            "Schedule the couple’s arrival about an hour after the start, so early guests have eaten",
            "Put the photobooth session right after the bersanding, when the hall is fullest",
            "Give the emcee the VIP list and correct name pronunciations a week before",
            "Appoint one family member as the contact for all vendors on the day"
          ]
        },
        {
          "tip": "Enter this schedule in the Schedule tab and it appears automatically on your digital invitation."
        }
      ]
    }
  },
  {
    "slug": "senarai-semak-persiapan",
    "cat": "persiapan",
    "date": "2026-12-04",
    "mins": 5,
    "ms": {
      "title": "Senarai semak persiapan kahwin: dari 12 bulan hingga seminggu sebelum",
      "excerpt": "Apa perlu dibuat dan bila, supaya vendor penting tidak penuh dan dokumen nikah siap tepat pada masanya.",
      "body": [
        {
          "p": "Vendor popular untuk hujung minggu musim cuti sekolah ditempah awal. Gunakan garis masa ini sebagai panduan, dan mula dengan perkara yang paling cepat penuh."
        },
        {
          "h": "12 hingga 6 bulan sebelum"
        },
        {
          "ul": [
            "Tetapkan tarikh dan bilangan majlis (sanding, bertandang)",
            "Bincang bajet dengan pasangan dan keluarga",
            "Tempah dewan atau katering",
            "Tempah jurugambar, emcee dan photobooth",
            "Mula kursus pra-perkahwinan"
          ]
        },
        {
          "h": "6 hingga 3 bulan sebelum"
        },
        {
          "ul": [
            "Tempah pelamin dan baju pengantin",
            "Siapkan senarai tetamu",
            "Pilih reka bentuk kad jemputan",
            "Mohon kebenaran berkahwin"
          ]
        },
        {
          "h": "3 hingga 1 bulan sebelum"
        },
        {
          "ul": [
            "Hantar kad jemputan dan buka RSVP",
            "Bayar deposit semua vendor",
            "Fitting akhir baju pengantin",
            "Sahkan atur cara dengan emcee"
          ]
        },
        {
          "h": "Seminggu sebelum"
        },
        {
          "ul": [
            "Sahkan semua vendor dan masa ketibaan",
            "Hantar peringatan RSVP",
            "Sediakan barang keperluan hari majlis",
            "Bayar baki vendor ikut perjanjian"
          ]
        },
        {
          "tip": "Semua tugasan ini ada dalam Senarai Semak planner the.syinfinity, siap dengan status dan keutamaan."
        }
      ]
    },
    "en": {
      "title": "Wedding planning checklist: from 12 months to one week before",
      "excerpt": "What to do and when, so key vendors are not fully booked and your marriage documents are ready in time.",
      "body": [
        {
          "p": "Popular vendors for school-holiday weekends book up early. Use this timeline as a guide and start with what fills up fastest."
        },
        {
          "h": "12 to 6 months before"
        },
        {
          "ul": [
            "Set the date and number of receptions",
            "Agree the budget with your partner and families",
            "Book the hall or caterer",
            "Book the photographer, emcee and photobooth",
            "Start the pre-marriage course"
          ]
        },
        {
          "h": "6 to 3 months before"
        },
        {
          "ul": [
            "Book the dais and wedding outfits",
            "Finish the guest list",
            "Choose the invitation design",
            "Apply for marriage permission"
          ]
        },
        {
          "h": "3 to 1 months before"
        },
        {
          "ul": [
            "Send invitations and open RSVP",
            "Pay deposits to all vendors",
            "Final fitting of the outfits",
            "Confirm the programme with the emcee"
          ]
        },
        {
          "h": "One week before"
        },
        {
          "ul": [
            "Confirm every vendor and arrival time",
            "Send an RSVP reminder",
            "Pack the wedding-day essentials",
            "Pay vendor balances as agreed"
          ]
        },
        {
          "tip": "All these tasks are in the the.syinfinity planner checklist, with status and priority."
        }
      ]
    }
  },
  {
    "slug": "susun-bajet-kahwin",
    "cat": "bajet",
    "date": "2026-12-04",
    "mins": 4,
    "ms": {
      "title": "Cara susun bajet kahwin tanpa terlebih belanja",
      "excerpt": "Enam langkah mudah: dari jumlah dan sumber wang, ke bilangan tetamu, keutamaan dan rekod setiap bayaran vendor.",
      "body": [
        {
          "p": "Panduan kos perkahwinan 2026 menganggarkan majlis Melayu antara RM30,000 dan RM80,000. Julat itu besar, dan keputusan awal anda yang menentukan di mana anda berada."
        },
        {
          "link": {
            "text": "Sumber: iMoney, Kos perkahwinan 2026",
            "url": "https://www.imoney.my/ms/articles/kos-perkahwinan-malaysia"
          }
        },
        {
          "ol": [
            "Tetapkan jumlah keseluruhan dan sumbernya: tabungan pasangan dan sumbangan keluarga",
            "Tetapkan bilangan majlis dan tetamu dahulu, kerana tetamu menentukan kos makanan dan dewan",
            "Pilih dua keutamaan untuk dibelanjakan lebih, dan hadkan yang lain",
            "Simpan sebahagian bajet sebagai simpanan kecemasan untuk kos yang tidak dijangka",
            "Rekod setiap deposit dan baki vendor, dengan tarikh bayarnya",
            "Semak bajet setiap bulan bersama pasangan"
          ]
        },
        {
          "tip": "Tab Bajet dan Vendor & Bayaran dalam planner the.syinfinity menjejak hasil, perbelanjaan, deposit dan baki di satu tempat."
        }
      ]
    },
    "en": {
      "title": "How to plan a wedding budget without overspending",
      "excerpt": "Six simple steps: from the total and where the money comes from, to guest numbers, priorities and tracking every vendor payment.",
      "body": [
        {
          "p": "A 2026 wedding cost guide puts a Malay wedding at RM30,000 to RM80,000. That range is wide, and your early decisions decide where you land."
        },
        {
          "link": {
            "text": "Source: iMoney, Wedding costs 2026",
            "url": "https://www.imoney.my/ms/articles/kos-perkahwinan-malaysia"
          }
        },
        {
          "ol": [
            "Set the total and where it comes from: your savings and family contributions",
            "Fix the number of receptions and guests first, since guests drive food and hall costs",
            "Pick two priorities to spend more on, and cap the rest",
            "Keep part of the budget aside for unexpected costs",
            "Record every vendor deposit and balance, with its due date",
            "Review the budget monthly with your partner"
          ]
        },
        {
          "tip": "The Budget and Vendors & Payments tabs in the the.syinfinity planner track income, spending, deposits and balances in one place."
        }
      ]
    }
  },
  {
    "slug": "soalan-tanya-vendor-sebelum-deposit",
    "cat": "vendor",
    "date": "2026-12-05",
    "mins": 5,
    "ms": {
      "title": "8 soalan wajib tanya vendor sebelum bayar deposit",
      "excerpt": "Deposit biasanya tidak boleh dikembalikan. Tanya lapan soalan ini dahulu, supaya anda tahu apa yang anda bayar sebelum wang keluar.",
      "body": [
        {
          "p": "Deposit adalah titik tiada jalan balik. Selepas wang masuk, kuasa berunding anda hampir habis. Lima minit bertanya sebelum itu boleh menyelamatkan beberapa ribu ringgit kemudian."
        },
        {
          "p": "Bawa senarai ini setiap kali anda jumpa atau WhatsApp vendor, sama ada dewan, katering, jurugambar, mak andam atau emcee."
        },
        {
          "ol": [
            "Apa yang termasuk dalam harga ini, dan apa yang dikira tambahan? Minta senarai bertulis, bukan jawapan lisan.",
            "Deposit berapa, dan bolehkah dikembalikan jika majlis ditangguh? Minta jawapan dalam teks supaya ada rekod.",
            "Baki perlu dijelaskan bila? Tarikh yang jelas, bukan \"dekat-dekat majlis\".",
            "Berapa lama vendor berada di majlis, dan kadar lebih masa berapa sejam? Majlis bersanding biasa berjalan lima jam, banyak pakej hanya tiga jam.",
            "Caj perjalanan ada atau tidak, dan berapa? Minta jumlah tetap untuk lokasi anda, bukan \"bergantung\".",
            "Vendor ambil berapa majlis pada hari yang sama? Jika dua, tanya majlis anda sesi pagi atau petang.",
            "Siapa yang betul-betul datang pada hari majlis? Nama orang, bukan nama syarikat. Ini penting untuk jurugambar dan emcee.",
            "Jika vendor tidak dapat hadir, apa pelannya? Vendor yang serius ada orang ganti."
          ]
        },
        {
          "h": "Tiga tanda vendor yang patut anda elak"
        },
        {
          "ul": [
            "Enggan bagi apa-apa secara bertulis, dan minta anda percaya sahaja",
            "Desak anda bayar deposit hari itu juga sebab \"tarikh nak kena orang lain\"",
            "Tidak boleh tunjuk kerja penuh dari satu majlis, cuma potongan terbaik dari banyak majlis"
          ]
        },
        {
          "note": "Simpan semua resit, sebut harga dan tangkap skrin perbualan WhatsApp dalam satu fail. Jika timbul pertikaian, rekod bertulis itu satu-satunya perkara yang menolong anda."
        },
        {
          "tip": "Tab Vendor & Bayaran dalam planner menyimpan deposit, baki dan tarikh perlu bayar untuk setiap vendor, jadi tiada bayaran yang tercicir."
        }
      ]
    },
    "en": {
      "title": "8 questions to ask a vendor before you pay the deposit",
      "excerpt": "Deposits are usually non-refundable. Ask these eight questions first, so you know what you are paying for before the money leaves.",
      "body": [
        {
          "p": "The deposit is the point of no return. Once the money is in, most of your negotiating power is gone. Five minutes of questions before that can save you thousands later."
        },
        {
          "p": "Take this list to every vendor meeting or WhatsApp chat, whether it is the hall, caterer, photographer, makeup artist or emcee."
        },
        {
          "ol": [
            "What is included in this price, and what counts as an add-on? Ask for it in writing, not as a verbal answer.",
            "How much is the deposit, and is it refundable if the event is postponed? Get the answer in text so there is a record.",
            "When is the balance due? A clear date, not \"closer to the day\".",
            "How many hours is the vendor on site, and what is the overtime rate per hour? A typical reception runs five hours, while many packages cover only three.",
            "Is there a travel charge, and how much? Ask for a fixed amount for your location, not \"it depends\".",
            "How many events does the vendor take on the same day? If two, ask whether yours is the morning or afternoon slot.",
            "Who actually turns up on the day? A person's name, not the company name. This matters most for photographers and emcees.",
            "If the vendor cannot make it, what is the backup plan? Serious vendors have a stand-in."
          ]
        },
        {
          "h": "Three signs you should walk away"
        },
        {
          "ul": [
            "Refuses to put anything in writing and asks you to just trust them",
            "Pushes you to pay the deposit today because \"someone else wants the date\"",
            "Cannot show one full event, only the best clips from many different ones"
          ]
        },
        {
          "note": "Keep every receipt, quote and WhatsApp screenshot in one file. If a dispute comes up, that written record is the only thing that helps you."
        },
        {
          "tip": "The Vendors & Payments tab in the planner stores each vendor's deposit, balance and due date, so no payment slips through."
        }
      ]
    }
  }
];

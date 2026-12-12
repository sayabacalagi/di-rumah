"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { SystemLessonLite } from "./SystemLessonsClient";

interface Props {
  systemSlug: string;
  systemName: string;
  lessons: SystemLessonLite[];
}

interface ClinicalGroupData {
  name: string;
  ordinal: string;
  description: string;
  items: SystemLessonLite[];
  subgroups: string[];
  completedCount: number;
}

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  "mata merah — visus normal":
    "Kelainan permukaan okular, konjungtiva, palpebra, dan episklera tanpa penurunan tajam penglihatan.",
  "mata merah — visus turun":
    "Kegawatdaruratan kornea, uvea anterior, glaukoma akut, infeksi intraokular, dan trauma bola mata.",
  "mata tenang — visus turun":
    "Penurunan penglihatan progresif maupun mendadak pada lensa, retina, saraf optik, glaukoma kronik, dan refraksi.",
  "kelainan struktural & khusus":
    "Kelainan posisi palpebra, aparatus lakrimal, motilitas okular, glaukoma kongenital, serta neoplasma mata.",
  "telinga — otalgia":
    "Nyeri telinga akut maupun kronis akibat infeksi telinga luar, telinga tengah, mastoiditis, dan barotrauma.",
  "telinga — gangguan pendengaran":
    "Pendekatan tuli konduktif dan sensorineural mulai dari serumen obturans hingga tuli mendadak.",
  "telinga — vertigo":
    "Pusing berputar perifer akibat BPPV, penyakit Meniere, labirintitis akut, dan neuritis vestibular.",
  "telinga — tinitus":
    "Evaluasi dan pembedaan tinitus subjektif serta tinitus objektif.",
  "telinga — otorrhea":
    "Keluarnya sekret dari liang telinga pada OMSK, OMA perforasi, dan otitis eksterna.",
  "hidung — obstruksi hidung & rinore":
    "Rhinitis alergi, rhinosinusitis akut-kronis, polip nasi, dan deviasi septum.",
  "hidung — epistaksis":
    "Penanganan perdarahan hidung anterior dan posterior beserta red flags kegawatdaruratan.",
  "hidung — gangguan penciuman":
    "Pendekatan anosmia konduktif dan sensorineural.",
  "tenggorok — nyeri tenggorok":
    "Tonsilitis akut, faringitis akut-kronis, dan abses peritonsil.",
  "tenggorok — serak":
    "Gangguan suara akibat laringitis, nodul pita suara, hingga karsinoma laring.",
  "tenggorok — disfagia":
    "Kesulitan menelan orofaringeal dan kegawatdaruratan benda asing tenggorok.",
  "tenggorok — snoring & sleep apnea":
    "Evaluasi mendengkur dan Obstructive Sleep Apnea.",
  "kepala & leher — massa leher":
    "Karsinoma nasofaring, limfadenopati, kista brankial, tumor kelenjar liur, dan pembesaran tiroid.",
  "kepala & leher — trauma & benda asing tht":
    "Tatalaksana benda asing telinga, hidung, tenggorok serta trauma hidung dan laring.",
  "lesi eksematosa & dermatitis":
    "Dermatitis atopik, kontak alergi-iritan, numularis, seboroik, dan liken simpleks kronikus.",
  "lesi papuloskuamosa":
    "Psoriasis vulgaris, pitiriasis rosea, pitiriasis versikolor, dan liken planus.",
  "lesi vesikobulosa autoimun":
    "Pemfigus vulgaris, pemfigoid bulosa, dermatitis herpetiformis, dan porfiria kutanea tarda.",
  "lesi pustular & akne":
    "Akne vulgaris, folikulitis, dan hidradenitis supurativa.",
  "urtikaria & angioedema":
    "Urtikaria akut-kronik, angioedema, serta pendekatan kegawatdaruratan anafilaksis.",
  "infeksi bakteri kulit":
    "Pioderma, SSSS, selulitis, erisipelas, kusta beserta reaksinya, dan sifilis kulit.",
  "infeksi jamur kulit":
    "Kandidiasis kutis-mukosa, dermatofitosis (tinea), onikomikosis, dan aspergillosis kulit.",
  "infeksi virus kulit":
    "Herpes simpleks, herpes zoster, varicella, moluskum kontagiosum, veruka, dan HFMD.",
  "infeksi parasit kulit":
    "Skabies, pedikulosis, dan cutaneous larva migrans.",
  "gangguan pigmentasi":
    "Vitiligo, melasma, dan hiperpigmentasi pascainflamasi.",
  "gangguan rambut & kuku":
    "Alopesia areata, alopesia androgenetik, dan paronikia.",
  "tumor kulit & lesi prakanker":
    "Karsinoma sel basal, karsinoma sel skuamosa, melanoma maligna, keratosis seboroik, dan aktinik.",
  "reaksi obat & eritema reaktif":
    "Fixed drug eruption, eritema multiforme, SJS-TEN, sindrom DRESS, dan eritema nodosum.",
  "ulkus & nodul inflamasi":
    "Pioderma gangrenosum, ulkus diabetikum, dan ulkus tropikum.",
  "luka bakar & trauma kulit":
    "Penilaian derajat, resusitasi luka bakar, serta luka robek dan kontusio.",
  "manifestasi kulit penyakit sistemik":
    "Sklerosis sistemik, lupus eritematosus sistemik, dan dermatomyositis.",
  "nyeri dada & sindrom koroner":
    "Sindrom koroner akut (STEMI, NSTEMI, UAP), penyakit jantung iskemik kronis, nyeri dada non-kardiak, dan diseksi aorta akut.",
  "gagal jantung":
    "Gagal jantung akut, gagal jantung kronik (HFrEF, HFpEF, HFmrEF), gagal jantung kiri-kanan, dan edema paru kardiogenik.",
  "hipertensi":
    "Hipertensi primer, hipertensi sekunder, serta kegawatdaruratan hipertensi emergensi dan urgensi.",
  "aritmia":
    "Takiaritmia supraventrikular dan ventrikular, bradiaritmia, blok AV, hingga sindrom aritmia khusus.",
  "penyakit katup jantung":
    "Stenosis dan regurgitasi katup mitral, aorta, trikuspid, serta pulmonal.",
  "penyakit miokardium & perikardium":
    "Kardiomiopati, miokarditis akut, perikarditis akut-konstriktif, dan tamponade jantung.",
  "penyakit vaskular":
    "Aneurisma aorta abdominalis, DVT, penyakit arteri perifer, emboli paru, koarktasio aorta, dan vaskulitis besar.",
  "penyakit jantung kongenital dewasa":
    "Tetralogi Fallot, VSD, ASD, PDA, dan transposisi arteri besar pada dewasa.",
  "endokarditis & infeksi jantung":
    "Endokarditis infektif dan non-infektif beserta pendekatan diagnostiknya.",
  "sinkop & keluhan terkait":
    "Evaluasi sinkop vasovagal, kardiogenik, situasional, dan presinkop.",
  "syok":
    "Pendekatan klinis syok kardiogenik, septik, hipovolemik, obstruktif, dan anafilaktik.",
  "intoksikasi kardiovaskular":
    "Penanganan intoksikasi digoksin dan overdosis beta blocker.",
  "batuk & infeksi saluran napas atas":
    "URTI, faringitis-tonsilitis, laringitis & croup, serta kegawatdaruratan epiglotitis akut.",
  "infeksi saluran napas bawah":
    "Pneumonia komunitas hingga nosokomial, pneumonia atipikal, abses paru, bronkiektasis, bronkiolitis, dan infeksi jamur paru.",
  "tuberkulosis":
    "TB paru aktif-laten, TB ekstraparu, program DOTS, TPT, hingga TB resisten obat.",
  "penyakit obstruktif saluran napas":
    "Asma bronkial dan status asmatikus, PPOK stabil-eksaserbasi, OSA, serta cor pulmonale.",
  "penyakit interstisial & fibrosis paru":
    "Fibrosis paru idiopatik, sarkoidosis, pneumokoniosis, dan mesotelioma maligna.",
  "penyakit pleura & mediastinum":
    "Efusi pleura transudat-eksudat, empiema, pneumotoraks, hemotoraks, kilotoraks, dan tumor mediastinum.",
  "neoplasma paru":
    "Kanker paru non-sel kecil, kanker paru sel kecil, nodul paru soliter, dan tumor karsinoid.",
  "penyakit vaskular paru":
    "Emboli paru akut, hipertensi pulmonal, CTEPH, dan emboli lemak.",
  "gagal napas & kegawatan respirasi":
    "Gagal napas tipe 1 dan 2, ARDS, aspirasi benda asing jalan napas, serta keracunan CO dan sianida.",
  "gangguan respirasi terkait tidur & lain-lain":
    "Obesitas hipoventilasi syndrome dan edema paru kardiogenik.",
  "nyeri kepala":
    "Nyeri kepala primer (migrain, TTH, cluster) dan nyeri kepala sekunder berisiko tinggi (SAH, IIH, GCA, CSVT).",
  "stroke & penyakit serebrovaskular":
    "Stroke iskemik akut, stroke hemoragik, stroke batang otak-serebelum, malformasi vaskular, dan tatalaksana golden period.",
  "kejang & epilepsi":
    "Epilepsi umum-fokal, status epileptikus, sindrom epilepsi, serta kejang simptomatik.",
  "gangguan motorik & kelemahan non-stroke":
    "Penyakit neuromuskular (GBS, MG, ALS), penyakit medula spinalis, dan paralisis wajah perifer.",
  "gangguan kesadaran & sinkop":
    "Pendekatan koma, ensefalopati metabolik-toksik, serta sinkop vasovagal dan ortostatik.",
  "gangguan kognitif & demensia":
    "Demensia Alzheimer, vaskular, frontotemporal, Lewy body, delirium, MCI, dan NPH.",
  "gangguan bicara, bahasa & menelan":
    "Afasia Broca-Wernicke-global, disartria berbagai tipe, dan disfagia neurogenik.",
  "gangguan gerak":
    "Parkinsonisme, gangguan hiperkinetik (Huntington, tremor, distonia), tic disorder, dan restless legs syndrome.",
  "nyeri neuropatik & neuralgia":
    "Neuralgia trigeminal, post-herpetik, nyeri neuropatik perifer, dan nyeri talamik.",
  "gangguan tidur neurologis":
    "Narkolepsi, insomnia neurologis, dan parasomnia.",
  "infeksi sistem saraf pusat":
    "Meningitis bakterial-TB-viral-jamur, ensefalitis, abses otak, infeksi SSP khusus, dan prion disease.",
  "penyakit demielinasi":
    "Sklerosis multipel, ADEM, dan leukodystrophy.",
  "tumor otak & medula spinalis":
    "Tumor otak primer, tumor medula spinalis, metastasis SSP, dan sindrom hipertensi intrakranial.",
  "trauma neurologi":
    "Trauma kepala (EDH, SDH, kontusio, concussion), trauma medula spinalis, dan cedera saraf perifer.",
  "hidrosefalus & gangguan csf":
    "Hidrosefalus komunikans-nonkomunikans, peningkatan TIK, herniasi serebri, dan kebocoran CSF.",
  "neuropati perifer":
    "Polineuropati, mononeuropati (CTS, tarsal tunnel), radikulopati, dan plexopathy.",
  "gangguan perkembangan & neurokutaneus":
    "ASD, ADHD, cerebral palsy, serta sindrom neurokutaneus (TSC, NF, Sturge-Weber).",
  "neuro-oftalmologi & vestibular":
    "Neuritis optik, papilledema, vertigo sentral, vestibular migrain, dan gangguan pendengaran neurologis.",
  "esofagus":
    "Gangguan motilitas dan struktural esofagus, GERD, esofagitis, neoplasma esofagus, serta perdarahan varises atau Mallory-Weiss.",
  "lambung & duodenum":
    "Gastritis akut-kronik, gastropati NSAID, ulkus peptikum, dispepsia, gastroparesis, sindrom Zollinger-Ellison, dan perdarahan SCBA.",
  "usus halus":
    "Gangguan absorpsi (celiac, intoleransi laktosa, SIBO, Whipple), enteritis, obstruksi usus halus, iskemia mesenterika, dan neoplasma.",
  "kolon & rektum":
    "IBD (kolitis ulseratif, Crohn), IBS, divertikular, kolitis, perdarahan SCBB, volvulus-obstruksi kolon, kanker kolorektal, dan anorektal.",
  "hati":
    "Hepatitis virus-autoimun-toksik, sirosis kompensata-dekompensata, ALD, HCC, MASLD/MASH, gagal hati, vaskular hati, dan abses hati.",
  "bilier":
    "Kolelitiasis, kolesistitis akut-kronik, koledokolitiasis, kolangitis, diskinesia bilier, dan kanker kandung empedu.",
  "pankreas":
    "Pankreatitis akut-kronik, neoplasma pankreas, komplikasi pankreatitis, serta insufisiensi pankreas eksokrin.",
  "infeksi & parasit gastrointestinal":
    "Diare infektif, infeksi bakteri dan parasit usus (amebiasis, giardiasis, kecacingan), TB GI, serta infeksi virus enterik.",
  "peritoneum & rongga abdomen":
    "Peritonitis (SBP, sekunder, tersier), asites transudat-eksudat, pneumoperitoneum & perforasi, serta neoplasma peritoneum.",
  "apendisitis & akut abdomen":
    "Apendisitis akut-komplikata-kronik, pendekatan akut abdomen dan kolik abdomen, serta mual-muntah berulang.",
  "glomerulopati":
    "Sindrom nefrotik, sindrom nefritik, glomerulopati terkait penyakit sistemik, serta HUS dan TTP.",
  "gagal ginjal & penyakit ginjal kronis":
    "Acute kidney injury (pre-renal, renal, post-renal), CKD stadium KDIGO, AIN, ATN, dan sindrom hepatorenal.",
  "penyakit ginjal kistik & kongenital":
    "Penyakit ginjal polikistik (ADPKD, ARPKD), kista ginjal simpleks, sindrom Alport, VUR, dan kelainan kongenital.",
  "penyakit vaskular ginjal":
    "Stenosis arteri renalis, trombosis vena renalis, infark ginjal, dan nefrosklerosis hipertensif.",
  "gangguan elektrolit & asam-basa":
    "Gangguan natrium, kalium, kalsium-fosfor, magnesium, keseimbangan asam-basa, dan gangguan cairan.",
  "infeksi saluran kemih":
    "ISK tidak komplikata, ISK komplikata (pielonefritis, abses, urosepsis), ISK berulang, dan infeksi genitalia pria.",
  "nefrolitiasis & uropati obstruktif":
    "Batu saluran kemih, hidronefrosis dan obstruksi saluran kemih, retensi urin, serta gangguan eliminasi urin.",
  "penyakit prostat":
    "Hiperplasia prostat jinak (BPH) dengan LUTS atau komplikasi serta kanker prostat.",
  "neoplasma ginjal & urologi":
    "Karsinoma sel ginjal, kanker kandung kemih, kanker ureter, tumor testis, tumor penis, dan tumor adrenal terkait.",
  "trauma saluran kemih":
    "Trauma ginjal, trauma buli, trauma uretra, serta trauma genitalia eksterna dan torsio testis.",
  "kelainan genitalia pria":
    "Fimosis dan parafimosis, priapismus, varikokel, hidrokel, spermatocele, dan disfungsi ereksi.",
  "gangguan ginjal lain":
    "Nefropati akibat obat, nefropati kontras, rhabdomiolisis dengan AKI, dan sindrom lisis tumor.",
  "artritis & penyakit sendi inflamasi":
    "Rheumatoid arthritis, spondyloartritis, artritis kristal (gout, pseudogout), artritis infeksi, dan osteoartritis.",
  "penyakit autoimun sistemik terkait msk":
    "Sklerosis sistemik, polimiositis & dermatomiositis, vaskulitis sistemik, fibromialgia, dan sindrom antifosfolipid.",
  "penyakit tulang metabolik":
    "Osteoporosis, osteomalasia & rakhitis, penyakit Paget tulang, hiperparatiroidisme, dan osteodistrofi ginjal.",
  "infeksi tulang & sendi":
    "Osteomielitis akut-kronik-vertebra, infeksi prostesis sendi, serta selulitis, abses otot, dan fasciitis nekrotikans.",
  "fraktur & trauma muskuloskeletal":
    "Fraktur ekstremitas atas-bawah, tulang belakang & pelvis, dislokasi, cedera ligamen-meniskus, dan sindrom kompartemen.",
  "nyeri punggung & tulang belakang":
    "Nyeri punggung akut-kronik-radikular, HNP, stenosis spinal, spondilolistesis, skoliosis-kifosis-lordosis, dan spondilitis.",
  "nekrosis & penyakit tulang non-infeksi":
    "Nekrosis avaskular, penyakit tulang anak (Perthes, SCFE, Osgood-Schlatter), osteokondritis dissekans, dan kista tulang.",
  "neoplasma tulang & jaringan lunak":
    "Tumor tulang jinak dan ganas (osteosarkoma, kondrosarkoma, Ewing), metastasis tulang, tumor jaringan lunak, dan sendi.",
  "tendinopati & bursitis":
    "Tendinopati bahu, sikut, pergelangan-tangan, tungkai, serta bursitis regional.",
  "neuropati kompresif terkait msk":
    "Sindrom terowongan tarsal, sindrom thoracic outlet, dan sindrom piriformis.",
  "gangguan muskuloskeletal lain":
    "Deformitas kaki, nyeri panggul & bahu lain, kelainan tulang belakang lain, mialgia-miositis, dan komplikasi sistemik.",
  "diabetes mellitus":
    "DM tipe 1, DM tipe 2, DM gestasional, tipe khusus (MODY, LADA), serta komplikasi akut (DKA, HHS, hipoglikemia) dan kronik.",
  "sindrom metabolik & obesitas":
    "Sindrom metabolik, klasifikasi obesitas, dislipidemia, serta defisit nutrisi dan malnutrisi.",
  "penyakit tiroid":
    "Hipotiroidisme, hipertiroidisme (Graves, Plummer), tiroiditis, gondok dan nodul tiroid, hingga neoplasma tiroid.",
  "penyakit hipofisis & hipotalamus":
    "Adenoma hipofisis, defisiensi dan kelebihan hormon hipofisis, serta gangguan hipofisis posterior (DI, SIADH).",
  "penyakit adrenal":
    "Insufisiensi adrenal (Addison), sindrom Cushing, hiperaldosteronisme, feokromositoma, dan hiperplasia adrenal kongenital.",
  "penyakit paratiroid & kalsium":
    "Hiperparatiroidisme, hipoparatiroidisme, gangguan kalsium-fosfor-magnesium, dan penyakit tulang metabolik endokrin.",
  "sindrom poliglandular & neoplasma endokrin multipel":
    "Sindrom poliglandular autoimun (APS), neoplasia endokrin multipel (MEN), insulinoma, dan gastrinoma.",
  "gangguan gonad & pubertas":
    "Pubertas prekoks dan terlambat, hipogonadisme, ginekomastia, sindrom Klinefelter, dan sindrom Turner.",
  "gangguan metabolik bawaan":
    "Lipid storage diseases, gangguan metabolik asam amino dan karbohidrat, serta Wilson, hemokromatosis, dan porfiria.",
  "krisis endokrin & kegawatan":
    "Penanganan kegawatdaruratan krisis adrenal, krisis tiroid, koma miksedema, DKA, HHS, hipoglikemia berat, dan krisis feokromositoma.",
  "nutrisi klinis & gangguan terkait":
    "Defisiensi vitamin dan mineral, gangguan makan, nutrisi pada penyakit kronik, enteral-parenteral, dan refeeding syndrome.",
  "anemia":
    "Anemia mikrositik, normositik, makrositik, polisitemia, serta anemia pada populasi khusus.",
  "gangguan hemostasis & perdarahan":
    "Trombositopenia (ITP, HIT, TTP), hemofilia dan vWD, koagulopati didapat (DIC), serta trombosis dan trombofilia.",
  "gangguan leukosit & mieloproliferatif":
    "Leukopenia-neutropenia, reaksi leukemoid, gangguan mieloproliferatif kronik (CML, ET, mielofibrosis), dan MDS.",
  "leukemia":
    "Leukemia akut (ALL, AML), leukemia kronik (CLL, hairy cell), serta komplikasi sindrom lisis tumor dan leukostasis.",
  "limfoma":
    "Limfoma Hodgkin, limfoma non-Hodgkin indolen, agresif, dan ekstranodal, serta PTLD.",
  "mieloma & gangguan plasma sel":
    "Mieloma multipel, makroglobulinemia Waldenstrom, amiloidosis sistemik, MGUS, plasmasitoma, dan POEMS.",
  "imunodefisiensi":
    "Imunodefisiensi primer (SCID, XLA, CVID, DiGeorge, CGD), imunodefisiensi sekunder, dan infeksi oportunistik.",
  "penyakit autoimun sistemik":
    "Lupus eritematosus sistemik, sindrom antifosfolipid, vaskulitis sistemik, dan sarkoidosis.",
  "reaksi alergi & anafilaksis":
    "Reaksi hipersensitivitas tipe I–IV, anafilaksis, alergi makanan, alergi obat, alergi lingkungan, dan urtikaria-angioedema.",
  "infeksi terkait hematologi-imunologi":
    "HIV/AIDS, infeksi oportunistik, infeksi virus terkait (HSV, VZV, EBV, campak), sepsis, dan infeksi jamur invasif.",
  "reaksi transfusi & komplikasi transfusi":
    "Reaksi transfusi akut (hemolitik, febril, TRALI), reaksi transfusi lambat (TA-GVHD), dan kelebihan besi.",
  "neoplasma padat terkait imunologi":
    "Rujukan silang neoplasma padat utama (payudara, paru, kolorektal, serviks, melanoma, sarkoma, dan neuroendokrin).",
  "perdarahan kehamilan muda":
    "Abortus berbagai tipe, kehamilan ektopik terganggu, penyakit trofoblas gestasional (mola, koriokarsinoma), dan perdarahan implantasi.",
  "perdarahan kehamilan lanjut & persalinan":
    "Plasenta previa, solusio plasenta, vasa previa, ruptur uteri, inversio uteri, PPH primer-sekunder, dan spektrum plasenta akreta.",
  "hipertensi dalam kehamilan":
    "Hipertensi kronik, hipertensi gestasional, preeklampsia dengan atau tanpa gejala berat, eklampsia, dan sindrom HELLP.",
  "gangguan kehamilan lain":
    "Hiperemesis gravidarum, anemia kehamilan, KPD, postterm, IUGR, gemeli, polihidramnion-oligohidramnion, ICP, TORCH, dan korioamnionitis.",
  "persalinan & distosia":
    "Persalinan normal dan preterm, distosia, malpresentasi-malposisi, prolaps tali pusat, VBAC, seksio sesarea, dan komplikasi persalinan.",
  "nifas & laktasi":
    "Infeksi nifas (endometritis, mastitis, abses payudara, sepsis), gangguan laktasi, dan depresi pascasalin.",
  "gangguan menstruasi & perdarahan uterus":
    "Amenorea, dismenore, perdarahan uterus abnormal (PALM-COEIN), PCOS, POI, serta menopause dan perimenopause.",
  "nyeri panggul & endometriosis":
    "Endometriosis, penyakit radang panggul (PID), kista dan abses Bartholin, serta sindrom nyeri panggul kronik.",
  "massa panggul & neoplasma ginekologi":
    "Mioma uteri, kista dan torsio ovarium, serta kanker ovarium, endometrium, serviks, dan vulva.",
  "infeksi ginekologi":
    "Vaginosis bakterial, kandidiasis, trikomoniasis, servisitis, penyakit menular seksual, dan infeksi terkait kehamilan.",
  "payudara":
    "Kelainan payudara jinak (fibroadenoma, kista, papilloma), lesi prakanker (LCIS, DCIS), kanker payudara, dan mastalgia.",
  "infertilitas & kontrasepsi":
    "Evaluasi infertilitas primer-sekunder, pilihan kontrasepsi hormonal dan non-hormonal, serta konseling WHO MEC.",
  "gangguan dasar panggul & uroginekologi":
    "Prolaps organ panggul (sistokel, rektokel, prolaps uteri), inkontinensia urin wanita, dan fistula obstetri.",
  "andrologi":
    "Disfungsi seksual pria, infertilitas pria, hipogonadisme, infeksi reproduksi pria, dan kelainan kongenital genitalia pria.",
  "demam pada anak":
    "Demam tanpa fokus, demam tifoid, dengue, malaria, eksantema (campak, rubela, roseola, skarlatina), Kawasaki, pertusis, difteri, dan sepsis neonatorum.",
  "diare & dehidrasi":
    "Diare akut dan dehidrasi, GEA, intususepsi, malrotasi-volvulus, Hirschsprung, atresia bilier-duodenum, stenosis pilorus, dan alergi susu sapi.",
  "sesak napas & batuk":
    "Bronkiolitis akut, croup, epiglotitis akut, pneumonia anak, tuberkulosis anak, fibrosis kistik, atresia esofagus, dan asma anak.",
  "kejang":
    "Kejang demam sederhana dan kompleks, kejang neonatus, status epileptikus anak, serta kejang simptomatik.",
  "ikterus neonatorum":
    "Ikterus fisiologis dan patologis, hiperbilirubinemia indirek dan direk, serta pencegahan kernikterus.",
  "gagal tumbuh & gizi buruk":
    "Failure to thrive, kwashiorkor, marasmus, marasmus-kwashiorkor, dan defisiensi mikronutrien anak.",
  "sianosis & penyakit jantung bawaan":
    "TGA, VSD-ASD, PDA, Tetralogi Fallot, perbedaan penyakit jantung anak-dewasa, hipertensi anak, dan penyakit jantung rematik.",
  "kegawatan neonatal":
    "Asfiksia perinatal, neonatus biru-kuning-pucat, kegawatan saluran cerna dan trauma neonatal, pelayanan neonatal esensial, dan syok pediatrik.",
  "penyakit infeksi anak lain":
    "Poliomyelitis dan HIV pada anak beserta rujukan silang infeksi pediatri utama.",
  "gangguan perkembangan & perilaku":
    "Autisme anak, ADHD, sindrom Reye, gangguan belajar, dan cerebral palsy.",
  "imunisasi & pencegahan":
    "Imunisasi dasar lengkap IDAI, tata laksana KIPI, jadwal imunisasi nasional, dan kontraindikasi imunisasi.",
  "neoplasma anak":
    "Leukemia anak, osteosarkoma, tumor Wilms (nefroblastoma), dan neuroblastoma.",
  "penyakit metabolik & genetik anak":
    "Defek siklus urea dan gangguan metabolik bawaan lain pada anak.",
  "gangguan pediatri lain":
    "Enterokolitis nekrotikans (NEC), retinopati of prematurity (ROP), dan sindrom hemolitik uremik pada anak.",
  "gangguan mood":
    "Gangguan depresi mayor hingga pascasalin, gangguan bipolar I-II, siklotimik, serta episode mania dan hipomania.",
  "gangguan ansietas":
    "GAD, gangguan panik, agorafobia, fobia sosial-spesifik, OCD, PTSD, acute stress disorder, dan gangguan penyesuaian.",
  "gangguan psikotik":
    "Skizofrenia berbagai subtipe, gangguan skizofreniform, psikotik singkat, skizoafektif, delusional, dan psikosis organik.",
  "gangguan perkembangan & perilaku anak":
    "ADHD berbagai tipe, autism spectrum disorder, childhood disintegrative disorder, conduct disorder, ODD, dan gangguan tic.",
  "gangguan makan":
    "Anorexia nervosa tipe restriksi dan binge-purge, bulimia nervosa, serta binge eating disorder.",
  "gangguan tidur":
    "Insomnia akut dan kronik, hipersomnia, narkolepsi, restless legs syndrome, OSA, dan parasomnia.",
  "gangguan kepribadian":
    "Gangguan kepribadian Cluster A (paranoid, skizoid, skizotipal), Cluster B (antisosial, borderline, histrionik, narsistik), dan Cluster C.",
  "gangguan terkait zat & adiksi":
    "Intoksikasi, withdrawal, dan delirium tremens alkohol, serta gangguan penggunaan nikotin, opioid, kanabinoid, dan stimulan.",
  "gangguan neurotik & terkait stres":
    "Neuroticism, gangguan somatoform (somatisasi, konversi, nyeri), gangguan disosiatif, serta factitious dan malingering.",
  "gangguan kognitif & demensia psikiatri":
    "Delirium hiperaktif-hipoaktif-campuran, demensia dalam perspektif psikiatri, dan gangguan kognitif ringan.",
  "psikiatri perinatal & pascasalin":
    "Depresi antenatal, baby blues, depresi pascasalin, dan kegawatdaruratan psikosis pascasalin.",
  "psikiatri geriatri":
    "Depresi, ansietas, dan gangguan tidur pada lansia serta gangguan psikiatri dengan komorbid medis.",
  "psikiatri forensik":
    "Penilaian kapasitas hukum dan informed consent, visum psikiatrikum, serta rawat paksa dan pengampuan.",
  "kesehatan mental umum":
    "Menjaga kesehatan mental, stres dan burnout, serta promosi kesehatan mental dan pencegahan.",
  "psikiatri konsultasi-liaison":
    "Gangguan psikiatri pada penyakit medis umum, penyakit kronik, dan pasien kanker.",
  "demam tifoid & paratifoid":
    "Demam tifoid tanpa komplikasi dan berkomplikasi (perforasi, perdarahan, ensefalopati), demam paratifoid, serta interpretasi Widal.",
  "malaria":
    "Malaria tanpa komplikasi (falciparum, vivax, ovale, malariae), malaria berat (serebral, blackwater fever), populasi khusus, dan relaps.",
  "dengue, zika & chikungunya":
    "Demam dengue, DHF derajat I–IV, DSS, expanded dengue syndrome, serta infeksi Zika dan Chikungunya.",
  "infeksi bakteri tropis khusus":
    "Leptospirosis (termasuk penyakit Weil), rickettsiosis (scrub & murine typhus), melioidosis, kolera, anthrax, brucellosis, tetanus, dan difteri.",
  "infeksi virus tropis khusus":
    "Japanese encephalitis, rabies pascapaparan dan klinis, hantavirus, serta virus Nipah.",
  "infeksi parasit protozoa":
    "Amebiasis (kolitis, abses hati), giardiasis, leishmaniasis, tripanosomiasis, dan toksoplasmosis.",
  "infeksi parasit helmint":
    "Soil-transmitted helminths, enterobiasis, filariasis, schistosomiasis, taeniasis-cysticercosis, echinococcosis, dan trematodiasis hati.",
  "infeksi jamur tropis":
    "Sporotrichosis, chromoblastomycosis, mycetoma, dan infeksi jamur tropis lainnya.",
  "infeksi terkait vektor & zoonosis":
    "Japanese spotted fever, plague (pes), tularemia, serta infeksi zoonosis lain.",
  "demam berdarah & sindrom demam tropis lain":
    "Pendekatan demam akut tanpa fokus, FUO, demam dengan ruam, splenomegali, dan demam pada pasien imunokompromis.",
};

const SKDI_PRIORITY = [
  "mata merah — visus normal",
  "mata merah — visus turun",
  "mata tenang — visus turun",
  "kelainan struktural",
  "telinga — otalgia",
  "telinga — gangguan pendengaran",
  "telinga — vertigo",
  "telinga — tinitus",
  "telinga — otorrhea",
  "hidung — obstruksi hidung",
  "hidung — epistaksis",
  "hidung — gangguan penciuman",
  "tenggorok — nyeri tenggorok",
  "tenggorok — serak",
  "tenggorok — disfagia",
  "tenggorok — snoring",
  "kepala & leher — massa leher",
  "kepala & leher — trauma",
  "lesi eksematosa",
  "lesi papuloskuamosa",
  "lesi vesikobulosa",
  "lesi pustular",
  "urtikaria & angioedema",
  "infeksi bakteri kulit",
  "infeksi jamur kulit",
  "infeksi virus kulit",
  "infeksi parasit kulit",
  "gangguan pigmentasi",
  "gangguan rambut & kuku",
  "tumor kulit",
  "reaksi obat",
  "ulkus & nodul",
  "luka bakar",
  "manifestasi kulit",
  "nyeri dada & sindrom koroner",
  "gagal jantung",
  "hipertensi",
  "aritmia",
  "penyakit katup jantung",
  "penyakit miokardium & perikardium",
  "penyakit vaskular",
  "penyakit jantung kongenital dewasa",
  "endokarditis & infeksi jantung",
  "sinkop & keluhan terkait",
  "syok",
  "intoksikasi kardiovaskular",
  "batuk & infeksi saluran napas atas",
  "infeksi saluran napas bawah",
  "tuberkulosis",
  "penyakit obstruktif saluran napas",
  "penyakit interstisial & fibrosis paru",
  "penyakit pleura & mediastinum",
  "neoplasma paru",
  "penyakit vaskular paru",
  "gagal napas & kegawatan respirasi",
  "gangguan respirasi terkait tidur",
  "nyeri kepala",
  "stroke & penyakit serebrovaskular",
  "kejang & epilepsi",
  "gangguan motorik & kelemahan non-stroke",
  "gangguan kesadaran & sinkop",
  "gangguan kognitif & demensia",
  "gangguan bicara, bahasa & menelan",
  "gangguan gerak",
  "nyeri neuropatik & neuralgia",
  "gangguan tidur neurologis",
  "infeksi sistem saraf pusat",
  "penyakit demielinasi",
  "tumor otak & medula spinalis",
  "trauma neurologi",
  "hidrosefalus & gangguan csf",
  "neuropati perifer",
  "gangguan perkembangan & neurokutaneus",
  "neuro-oftalmologi & vestibular",
  "esofagus",
  "lambung & duodenum",
  "usus halus",
  "kolon & rektum",
  "hati",
  "bilier",
  "pankreas",
  "infeksi & parasit gastrointestinal",
  "peritoneum & rongga abdomen",
  "apendisitis & akut abdomen",
  "glomerulopati",
  "gagal ginjal & penyakit ginjal kronis",
  "penyakit ginjal kistik & kongenital",
  "penyakit vaskular ginjal",
  "gangguan elektrolit & asam-basa",
  "infeksi saluran kemih",
  "nefrolitiasis & uropati obstruktif",
  "penyakit prostat",
  "neoplasma ginjal & urologi",
  "trauma saluran kemih",
  "kelainan genitalia pria",
  "gangguan ginjal lain",
  "artritis & penyakit sendi inflamasi",
  "penyakit autoimun sistemik terkait msk",
  "penyakit tulang metabolik",
  "infeksi tulang & sendi",
  "fraktur & trauma muskuloskeletal",
  "nyeri punggung & tulang belakang",
  "nekrosis & penyakit tulang non-infeksi",
  "neoplasma tulang & jaringan lunak",
  "tendinopati & bursitis",
  "neuropati kompresif terkait msk",
  "gangguan muskuloskeletal lain",
  "diabetes mellitus",
  "sindrom metabolik & obesitas",
  "penyakit tiroid",
  "penyakit hipofisis & hipotalamus",
  "penyakit adrenal",
  "penyakit paratiroid & kalsium",
  "sindrom poliglandular & neoplasma endokrin multipel",
  "gangguan gonad & pubertas",
  "gangguan metabolik bawaan",
  "krisis endokrin & kegawatan",
  "nutrisi klinis & gangguan terkait",
  "anemia",
  "gangguan hemostasis & perdarahan",
  "gangguan leukosit & mieloproliferatif",
  "leukemia",
  "limfoma",
  "mieloma & gangguan plasma sel",
  "imunodefisiensi",
  "penyakit autoimun sistemik",
  "reaksi alergi & anafilaksis",
  "infeksi terkait hematologi-imunologi",
  "reaksi transfusi & komplikasi transfusi",
  "neoplasma padat terkait imunologi",
  "perdarahan kehamilan muda",
  "perdarahan kehamilan lanjut & persalinan",
  "hipertensi dalam kehamilan",
  "gangguan kehamilan lain",
  "persalinan & distosia",
  "nifas & laktasi",
  "gangguan menstruasi & perdarahan uterus",
  "nyeri panggul & endometriosis",
  "massa panggul & neoplasma ginekologi",
  "infeksi ginekologi",
  "payudara",
  "infertilitas & kontrasepsi",
  "gangguan dasar panggul & uroginekologi",
  "andrologi",
  "demam pada anak",
  "diare & dehidrasi",
  "sesak napas & batuk",
  "kejang",
  "ikterus neonatorum",
  "gagal tumbuh & gizi buruk",
  "sianosis & penyakit jantung bawaan",
  "kegawatan neonatal",
  "penyakit infeksi anak lain",
  "gangguan perkembangan & perilaku",
  "imunisasi & pencegahan",
  "neoplasma anak",
  "penyakit metabolik & genetik anak",
  "gangguan pediatri lain",
  "gangguan mood",
  "gangguan ansietas",
  "gangguan psikotik",
  "gangguan perkembangan & perilaku anak",
  "gangguan makan",
  "gangguan tidur",
  "gangguan kepribadian",
  "gangguan terkait zat & adiksi",
  "gangguan neurotik & terkait stres",
  "gangguan kognitif & demensia psikiatri",
  "psikiatri perinatal & pascasalin",
  "psikiatri geriatri",
  "psikiatri forensik",
  "kesehatan mental umum",
  "psikiatri konsultasi-liaison",
  "demam tifoid & paratifoid",
  "malaria",
  "dengue, zika & chikungunya",
  "infeksi bakteri tropis khusus",
  "infeksi virus tropis khusus",
  "infeksi parasit protozoa",
  "infeksi parasit helmint",
  "infeksi jamur tropis",
  "infeksi terkait vektor & zoonosis",
  "demam berdarah & sindrom demam tropis lain",
];

function getSkdiRank(name: string): number {
  const low = name.toLowerCase();
  const idx = SKDI_PRIORITY.findIndex((k) => low.includes(k));
  if (idx !== -1) return idx;
  if (low.includes("lain-lain") || low.includes("khusus") || low.includes("struktural")) {
    return 98;
  }
  return 50;
}

function getCategoryDescription(name: string): string {
  const low = name.toLowerCase();
  for (const [k, desc] of Object.entries(CATEGORY_DESCRIPTIONS)) {
    if (low.includes(k)) return desc;
  }
  return "Kumpulan kondisi klinis dan topik SKDI yang dikelompokkan berdasarkan manifestasi serta pendekatan pemeriksaan.";
}

function getClinicalGroupName(group: string): string {
  const parts = (group || "").split("/").filter(Boolean);
  return parts[1] ?? "Daftar Penyakit SKDI";
}

function getSubgroupName(group: string): string {
  const parts = (group || "").split("/").filter(Boolean);
  return parts.slice(2).join(" · ") || "Umum";
}

function formatQuestionMeta(count: number): string {
  if (count === 0) return "Draft · Belum ada soal";
  return `${count} soal tersedia`;
}

function StatusLabel({ lesson }: { lesson: SystemLessonLite }) {
  if (lesson.posttestScore === null) {
    return (
      <span className="text-xs" style={{ color: "var(--dr-muted)" }}>
        Belum dipelajari
      </span>
    );
  }
  const pass = lesson.posttestScore >= 70;
  return (
    <span
      className="dr-tabular text-xs font-medium"
      style={{ color: pass ? "var(--dr-forest, #1f5c4d)" : "#9a5b13" }}
    >
      Selesai · Nilai {Math.round(lesson.posttestScore)}
      {lesson.isRetake ? " (Ulang)" : ""}
    </span>
  );
}

function ClinicalTopicCard({
  systemSlug,
  lesson,
  parentGroup,
}: {
  systemSlug: string;
  lesson: SystemLessonLite;
  parentGroup?: string;
}) {
  const subgroup = getSubgroupName(lesson.group);
  const isDraft = lesson.questionCount === 0;

  return (
    <Link
      href={`/materi/${systemSlug}/${lesson.slug}`}
      className="group flex flex-col justify-between gap-4 rounded-xl border border-black/12 bg-white/45 p-4 transition-all duration-200 hover:border-black/30 hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black/50"
    >
      <div className="space-y-1.5">
        <p
          className="text-[10px] font-semibold uppercase tracking-[0.09em]"
          style={{ color: "var(--dr-muted)" }}
        >
          {parentGroup ? `${parentGroup} · ${subgroup}` : subgroup}
        </p>
        <h4
          className={`text-[15px] leading-snug tracking-[-0.01em] group-hover:underline ${
            isDraft ? "font-normal text-black/75" : "font-medium text-black/95"
          }`}
        >
          {lesson.title}
        </h4>
      </div>

      <div className="flex items-end justify-between gap-3 border-t border-black/[0.06] pt-3">
        <div className="space-y-0.5">
          <p className="dr-tabular text-xs text-black/60">
            {formatQuestionMeta(lesson.questionCount)}
          </p>
          <StatusLabel lesson={lesson} />
        </div>
        <span
          aria-hidden="true"
          className="text-sm text-black/35 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-black/75"
        >
          →
        </span>
      </div>
    </Link>
  );
}

export function ClinicalSkdiNavigator({ systemSlug, systemName, lessons }: Props) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [globalQuery, setGlobalQuery] = useState("");
  const [categoryQuery, setCategoryQuery] = useState("");
  const [selectedSubgroup, setSelectedSubgroup] = useState<string>("Semua");
  const [sortBy, setSortBy] = useState<"default" | "az" | "questions">("default");
  const [activeLetter, setActiveLetter] = useState<string | null>(null);

  // Bangun 4 kelompok klinis (Level 1 -> Level 2 -> Level 3)
  const clinicalGroups = useMemo<ClinicalGroupData[]>(() => {
    const map = new Map<string, SystemLessonLite[]>();
    for (const l of lessons) {
      const grp = getClinicalGroupName(l.group);
      const arr = map.get(grp) ?? [];
      arr.push(l);
      map.set(grp, arr);
    }

    return Array.from(map.entries())
      .sort((a, b) => {
        const diff = getSkdiRank(a[0]) - getSkdiRank(b[0]);
        return diff !== 0 ? diff : a[0].localeCompare(b[0], "id");
      })
      .map(([name, items], idx) => {
        const subSet = new Set<string>();
        let completedCount = 0;
        for (const it of items) {
          subSet.add(getSubgroupName(it.group));
          if (it.posttestScore !== null) completedCount++;
        }
        return {
          name,
          ordinal: String(idx + 1).padStart(2, "0"),
          description: getCategoryDescription(name),
          items,
          subgroups: Array.from(subSet),
          completedCount,
        };
      });
  }, [lessons]);

  // Pencarian global lintas seluruh dataset SKDI
  const globalResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    return lessons.filter((l) => {
      const grp = getClinicalGroupName(l.group).toLowerCase();
      const sub = getSubgroupName(l.group).toLowerCase();
      return (
        l.title.toLowerCase().includes(q) ||
        sub.includes(q) ||
        grp.includes(q)
      );
    });
  }, [lessons, globalQuery]);

  // Indeks alfabetis sekunder (A-Z)
  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    for (const l of lessons) {
      const ch = l.title.trim().charAt(0).toUpperCase();
      if (/[A-Z]/.test(ch)) set.add(ch);
    }
    return Array.from(set).sort();
  }, [lessons]);

  const letterResults = useMemo(() => {
    if (!activeLetter) return [];
    return lessons
      .filter((l) => l.title.trim().charAt(0).toUpperCase() === activeLetter)
      .sort((a, b) => a.title.localeCompare(b.title, "id"));
  }, [lessons, activeLetter]);

  // Data kategori yang sedang dibuka (View B: Clinical Topic Grid)
  const activeGroup = useMemo(
    () => clinicalGroups.find((g) => g.name === selectedCategory) ?? null,
    [clinicalGroups, selectedCategory]
  );

  const categoryFilteredItems = useMemo(() => {
    if (!activeGroup) return [];
    const q = categoryQuery.trim().toLowerCase();
    let list = activeGroup.items.filter((it) => {
      const sub = getSubgroupName(it.group);
      if (selectedSubgroup !== "Semua" && sub !== selectedSubgroup) return false;
      if (!q) return true;
      return it.title.toLowerCase().includes(q) || sub.toLowerCase().includes(q);
    });

    if (sortBy === "az") {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title, "id"));
    } else if (sortBy === "questions") {
      list = [...list].sort((a, b) => b.questionCount - a.questionCount);
    }
    return list;
  }, [activeGroup, categoryQuery, selectedSubgroup, sortBy]);

  function openCategory(name: string) {
    setSelectedCategory(name);
    setSelectedSubgroup("Semua");
    setCategoryQuery("");
    setSortBy("default");
    setActiveLetter(null);
  }

  function backToOverview() {
    setSelectedCategory(null);
    setSelectedSubgroup("Semua");
    setCategoryQuery("");
  }

  // =========================================================================
  // VIEW B: CLINICAL TOPIC GRID (Kategori Terpilih)
  // =========================================================================
  if (activeGroup) {
    return (
      <section id="bagian-skdi" className="scroll-mt-24 space-y-6">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb Klinis SKDI"
          className="flex flex-wrap items-center gap-1.5 text-xs"
          style={{ color: "var(--dr-muted)" }}
        >
          <Link href="/materi" className="hover:underline">
            Materi
          </Link>
          <span aria-hidden="true">/</span>
          <span>{systemName}</span>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={backToOverview}
            className="font-medium transition-opacity hover:underline"
            style={{ color: "var(--dr-forest, #1f5c4d)" }}
          >
            Klinis SKDI
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-black/80">{activeGroup.name}</span>
        </nav>

        {/* Category Header */}
        <div className="flex flex-col gap-4 border-b border-black/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="flex items-center gap-2.5">
              <span
                className="dr-tabular text-[11px] font-semibold uppercase tracking-[0.12em]"
                style={{ color: "var(--dr-forest, #1f5c4d)" }}
              >
                KELOMPOK {activeGroup.ordinal} · KLINIS SKDI
              </span>
              <span className="text-black/25">·</span>
              <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                {activeGroup.items.length} penyakit dalam kelompok ini
                {activeGroup.completedCount > 0
                  ? ` · ${activeGroup.completedCount} selesai`
                  : ""}
              </span>
            </div>
            <h2 className="font-editorial text-2xl leading-tight sm:text-3xl">
              {activeGroup.name}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
              {activeGroup.description}
            </p>
          </div>

          <button
            type="button"
            onClick={backToOverview}
            className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-black/15 px-3.5 py-2 text-xs font-medium transition-colors duration-200 hover:border-black/35 hover:bg-black/[0.03]"
          >
            <span aria-hidden="true">←</span>
            <span>Semua kelompok klinis</span>
          </button>
        </div>

        {/* Category Search + Sort */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <input
              type="search"
              value={categoryQuery}
              onChange={(e) => setCategoryQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setCategoryQuery("");
              }}
              placeholder={`Cari di ${activeGroup.name}...`}
              className="w-full rounded-full border border-black/15 bg-white/50 px-4 py-2 text-sm outline-none transition-colors focus:border-black/40 focus:bg-white/80"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="skdi-sort" style={{ color: "var(--dr-muted)" }}>
              Urutkan:
            </label>
            <select
              id="skdi-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "default" | "az" | "questions")}
              className="rounded-full border border-black/15 bg-white/50 px-3 py-1.5 text-xs font-medium outline-none focus:border-black/40"
            >
              <option value="default">Urutan Kurikulum</option>
              <option value="az">Abjad (A–Z)</option>
              <option value="questions">Soal Terbanyak</option>
            </select>
          </div>
        </div>

        {/* Subgroup Filter Pills */}
        {activeGroup.subgroups.length > 1 && (
          <div
            role="tablist"
            aria-label="Filter Subkelompok"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedSubgroup === "Semua"}
              onClick={() => setSelectedSubgroup("Semua")}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                selectedSubgroup === "Semua"
                  ? "border-transparent text-white"
                  : "border-black/12 bg-white/40 text-black/75 hover:border-black/30"
              }`}
              style={
                selectedSubgroup === "Semua"
                  ? { backgroundColor: "var(--dr-forest, #1f5c4d)" }
                  : undefined
              }
            >
              Semua ({activeGroup.items.length})
            </button>
            {activeGroup.subgroups.map((sub) => {
              const count = activeGroup.items.filter(
                (it) => getSubgroupName(it.group) === sub
              ).length;
              const active = selectedSubgroup === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedSubgroup(sub)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                    active
                      ? "border-transparent text-white"
                      : "border-black/12 bg-white/40 text-black/75 hover:border-black/30"
                  }`}
                  style={
                    active
                      ? { backgroundColor: "var(--dr-forest, #1f5c4d)" }
                      : undefined
                  }
                >
                  {sub} <span className="opacity-70">({count})</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Topic Grid */}
        {categoryFilteredItems.length === 0 ? (
          <div className="rounded-xl border border-black/10 bg-white/40 p-8 text-center space-y-3">
            <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
              Tidak ada penyakit yang cocok dengan pencarian &ldquo;{categoryQuery}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategoryQuery("");
                setSelectedSubgroup("Semua");
              }}
              className="rounded-full border border-black/15 px-3.5 py-1.5 text-xs font-medium hover:border-black/35"
            >
              Reset filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {categoryFilteredItems.map((item) => (
              <ClinicalTopicCard
                key={item.slug}
                systemSlug={systemSlug}
                lesson={item}
              />
            ))}
          </div>
        )}
      </section>
    );
  }

  // =========================================================================
  // VIEW A: CLINICAL CATEGORY LANDING + VIEW C: GLOBAL SEARCH & A-Z INDEX
  // =========================================================================
  const hasGlobalQuery = globalQuery.trim().length > 0;

  return (
    <section id="bagian-skdi" className="scroll-mt-24 space-y-7">
      {/* Editorial Header + Global SKDI Search */}
      <div className="flex flex-col gap-5 border-b border-black/10 pb-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl space-y-2">
          <p
            className="text-[11px] font-semibold uppercase tracking-[0.12em]"
            style={{ color: "var(--dr-forest, #1f5c4d)" }}
          >
            BAGIAN 02 · KLINIS SKDI
          </p>
          <h2 className="font-editorial text-3xl leading-[1.12] tracking-tight sm:text-4xl">
            Daftar Penyakit {systemName}.
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
            Jelajahi berbagai kondisi klinis berdasarkan manifestasi dan pendekatan pemeriksaan.
          </p>
          <p className="dr-tabular pt-1 text-xs font-medium text-black/60">
            {lessons.length} penyakit dan topik · {clinicalGroups.length} kelompok klinis
          </p>
        </div>

        <div className="w-full md:w-80">
          <div className="relative">
            <input
              type="search"
              value={globalQuery}
              onChange={(e) => {
                setGlobalQuery(e.target.value);
                if (e.target.value.trim()) setActiveLetter(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") setGlobalQuery("");
              }}
              placeholder="Cari penyakit atau topik..."
              aria-label={`Cari penyakit atau topik di ${systemName}`}
              className="w-full rounded-full border border-black/15 bg-white/55 px-4 py-2.5 text-sm outline-none transition-colors focus:border-black/40 focus:bg-white/85"
            />
          </div>
        </div>
      </div>

      {/* Mode 1: Hasil Pencarian Global SKDI */}
      {hasGlobalQuery ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
              Menampilkan <strong>{globalResults.length}</strong> hasil untuk &ldquo;{globalQuery}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setGlobalQuery("")}
              className="text-xs font-medium underline underline-offset-2 hover:opacity-75"
              style={{ color: "var(--dr-forest, #1f5c4d)" }}
            >
              Bersihkan pencarian
            </button>
          </div>

          {globalResults.length === 0 ? (
            <div className="rounded-xl border border-black/10 bg-white/40 p-8 text-center space-y-3">
              <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
                Tidak ditemukan penyakit atau subkelompok untuk &ldquo;{globalQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setGlobalQuery("")}
                className="rounded-full border border-black/15 px-3.5 py-1.5 text-xs font-medium hover:border-black/35"
              >
                Kembali ke kelompok klinis
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {globalResults.map((item) => (
                <ClinicalTopicCard
                  key={item.slug}
                  systemSlug={systemSlug}
                  lesson={item}
                  parentGroup={getClinicalGroupName(item.group)}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Mode 2: 4 Kartu Kategori Klinis Editorial */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {clinicalGroups.map((grp, idx) => (
              <button
                key={grp.name}
                type="button"
                onClick={() => openCategory(grp.name)}
                className={`group flex flex-col justify-between gap-6 rounded-2xl border p-6 text-left transition-all duration-200 hover:border-black/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black/50 ${
                  idx % 2 === 0
                    ? "border-black/12 bg-white/50 hover:bg-white/80"
                    : "border-black/12 bg-black/[0.018] hover:bg-white/75"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className="dr-tabular text-[11px] font-semibold uppercase tracking-[0.14em]"
                      style={{ color: "var(--dr-forest, #1f5c4d)" }}
                    >
                      {grp.ordinal}
                    </span>
                    <span className="dr-tabular text-xs font-medium text-black/55">
                      {grp.items.length} penyakit
                    </span>
                  </div>

                  <h3 className="font-editorial text-2xl leading-snug tracking-[-0.01em] text-black/95 group-hover:underline">
                    {grp.name}
                  </h3>

                  <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                    {grp.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-black/[0.07] pt-4 text-xs">
                  <span style={{ color: "var(--dr-muted)" }}>
                    {grp.completedCount > 0
                      ? `${grp.completedCount} dari ${grp.items.length} selesai`
                      : `${grp.subgroups.length} subkelompok`}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 font-medium"
                    style={{ color: "var(--dr-forest, #1f5c4d)" }}
                  >
                    <span>Jelajahi kelompok</span>
                    <span
                      aria-hidden="true"
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                    >
                      →
                    </span>
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Mode 3: Indeks Alfabetis Sekunder (Kalem, tidak menyaingi 4 kartu utama) */}
          {availableLetters.length > 0 && (
            <div className="space-y-4 border-t border-black/10 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p
                  className="text-[11px] font-semibold uppercase tracking-[0.1em]"
                  style={{ color: "var(--dr-muted)" }}
                >
                  Indeks Alfabetis Cepat
                </p>
                {activeLetter && (
                  <button
                    type="button"
                    onClick={() => setActiveLetter(null)}
                    className="text-xs underline underline-offset-2 hover:opacity-75"
                    style={{ color: "var(--dr-muted)" }}
                  >
                    Tutup indeks ({activeLetter})
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1">
                {availableLetters.map((letter) => {
                  const isActive = activeLetter === letter;
                  return (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => setActiveLetter(isActive ? null : letter)}
                      className={`dr-tabular h-7 w-7 rounded-md text-xs font-medium transition-colors duration-150 ${
                        isActive
                          ? "text-white"
                          : "border border-black/10 bg-white/40 text-black/70 hover:border-black/30 hover:text-black"
                      }`}
                      style={
                        isActive
                          ? { backgroundColor: "var(--dr-forest, #1f5c4d)" }
                          : undefined
                      }
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>

              {activeLetter && (
                <div className="space-y-3 pt-2">
                  <p className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                    Huruf <strong>{activeLetter}</strong> · {letterResults.length} penyakit
                  </p>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {letterResults.map((item) => (
                      <ClinicalTopicCard
                        key={item.slug}
                        systemSlug={systemSlug}
                        lesson={item}
                        parentGroup={getClinicalGroupName(item.group)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

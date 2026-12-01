
/* ==========================================
   COME HERE — LANGUAGE SYSTEM
   PART 4: language.js
   20 African languages
   ========================================== */

const COME_HERE_LANGUAGES = {

  en: {
    name: "English",
    subtitle: "Connect with people. Share your world.",
    email: "Email address",
    password: "Password",
    confirmPassword: "Confirm password",
    fullName: "Full name",
    username: "Username",
    birthdate: "Date of birth",
    profilePicture: "Profile picture",
    login: "Log in",
    signup: "Sign up",
    createAccount: "Create account",
    forgot: "Forgot password?",
    noAccount: "Don't have an account?",
    haveAccount: "Already have an account?",
    google: "Continue with Google",
    emailPlaceholder: "Enter your email",
    passwordPlaceholder: "Enter your password",
    confirmPlaceholder: "Enter password again",
    fullNamePlaceholder: "Enter your full name",
    usernamePlaceholder: "Choose a username",
    createPassword: "Create a password",
    checkEmail: "Check your email for verification.",
    passwordMismatch: "Passwords do not match.",
    invalidBirthdate: "Please enter a valid date of birth.",
    loginSuccess: "Login successful.",
    loading: "Please wait..."
  },

  rn: {
    name: "Kirundi",
    subtitle: "Hurira abantu. Sangiza abandi ivy'isi yawe.",
    email: "Email",
    password: "Ijambo ry'ibanga",
    confirmPassword: "Subiramwo ijambo ry'ibanga",
    fullName: "Amazina yawe",
    username: "Izina ukoresha",
    birthdate: "Itariki wavukiyeko",
    profilePicture: "Ifoto yawe",
    login: "Injira",
    signup: "Iyandikishe",
    createAccount: "Fungura konti",
    forgot: "Wibagiye ijambo ry'ibanga?",
    noAccount: "Nta konti ufise?",
    haveAccount: "Usanzwe ufise konti?",
    google: "Bandanya na Google",
    emailPlaceholder: "Andika email yawe",
    passwordPlaceholder: "Andika ijambo ry'ibanga",
    confirmPlaceholder: "Subiramwo ijambo ry'ibanga",
    fullNamePlaceholder: "Andika amazina yawe",
    usernamePlaceholder: "Hitamwo izina ukoresha",
    createPassword: "Rema ijambo ry'ibanga",
    checkEmail: "Raba muri email yawe kugira wemeze konti.",
    passwordMismatch: "Amajambo y'ibanga ntasa.",
    invalidBirthdate: "Andika neza itariki wavukiyeko.",
    loginSuccess: "Winjiye neza.",
    loading: "Rindira gato..."
  },

  sw: {
    name: "Kiswahili",
    subtitle: "Ungana na watu. Shiriki ulimwengu wako.",
    email: "Barua pepe",
    password: "Nenosiri",
    confirmPassword: "Thibitisha nenosiri",
    fullName: "Jina kamili",
    username: "Jina la mtumiaji",
    birthdate: "Tarehe ya kuzaliwa",
    profilePicture: "Picha ya wasifu",
    login: "Ingia",
    signup: "Jisajili",
    createAccount: "Fungua akaunti",
    forgot: "Umesahau nenosiri?",
    noAccount: "Huna akaunti?",
    haveAccount: "Tayari una akaunti?",
    google: "Endelea na Google",
    emailPlaceholder: "Weka barua pepe yako",
    passwordPlaceholder: "Weka nenosiri lako",
    confirmPlaceholder: "Rudia nenosiri",
    fullNamePlaceholder: "Weka jina lako kamili",
    usernamePlaceholder: "Chagua jina la mtumiaji",
    createPassword: "Tengeneza nenosiri",
    checkEmail: "Angalia barua pepe yako kuthibitisha akaunti.",
    passwordMismatch: "Nenosiri hazilingani.",
    invalidBirthdate: "Weka tarehe sahihi ya kuzaliwa.",
    loginSuccess: "Umeingia kikamilifu.",
    loading: "Tafadhali subiri..."
  },

  zu: {
    name: "isiZulu",
    subtitle: "Xhumana nabantu. Yabelana ngomhlaba wakho.",
    email: "Ikheli le-imeyili",
    password: "Iphasiwedi",
    confirmPassword: "Qinisekisa iphasiwedi",
    fullName: "Igama eligcwele",
    username: "Igama lomsebenzisi",
    birthdate: "Usuku lokuzalwa",
    profilePicture: "Isithombe sephrofayela",
    login: "Ngena",
    signup: "Bhalisa",
    createAccount: "Dala i-akhawunti",
    forgot: "Ukhohlwe iphasiwedi?",
    noAccount: "Awunayo i-akhawunti?",
    haveAccount: "Usunayo i-akhawunti?",
    google: "Qhubeka nge-Google",
    emailPlaceholder: "Faka i-imeyili yakho",
    passwordPlaceholder: "Faka iphasiwedi yakho",
    confirmPlaceholder: "Phinda iphasiwedi",
    fullNamePlaceholder: "Faka igama lakho eligcwele",
    usernamePlaceholder: "Khetha igama lomsebenzisi",
    createPassword: "Dala iphasiwedi",
    checkEmail: "Hlola i-imeyili yakho ukuze uqinisekise.",
    passwordMismatch: "Amaphasiwedi awafani.",
    invalidBirthdate: "Faka usuku lokuzalwa olulungile.",
    loginSuccess: "Ungene ngempumelelo.",
    loading: "Sicela ulinde..."
  },

  xh: {
    name: "isiXhosa",
    subtitle: "Nxibelelana nabantu. Yabelana ngehlabathi lakho.",
    email: "Idilesi ye-imeyile",
    password: "Igama lokugqitha",
    confirmPassword: "Qinisekisa igama lokugqitha",
    fullName: "Igama elipheleleyo",
    username: "Igama lomsebenzisi",
    birthdate: "Umhla wokuzalwa",
    profilePicture: "Umfanekiso weprofayile",
    login: "Ngena",
    signup: "Bhalisa",
    createAccount: "Yenza iakhawunti",
    forgot: "Ulibele igama lokugqitha?",
    noAccount: "Awunayo iakhawunti?",
    haveAccount: "Sele unayo iakhawunti?",
    google: "Qhubeka ngeGoogle",
    emailPlaceholder: "Faka i-imeyile yakho",
    passwordPlaceholder: "Faka igama lokugqitha",
    confirmPlaceholder: "Phinda igama lokugqitha",
    fullNamePlaceholder: "Faka igama lakho elipheleleyo",
    usernamePlaceholder: "Khetha igama lomsebenzisi",
    createPassword: "Yenza igama lokugqitha",
    checkEmail: "Jonga i-imeyile yakho ukuze uqinisekise.",
    passwordMismatch: "Amagama okugqitha awafani.",
    invalidBirthdate: "Faka umhla wokuzalwa ochanekileyo.",
    loginSuccess: "Ungene ngempumelelo.",
    loading: "Nceda ulinde..."
  },

  af: {
    name: "Afrikaans",
    subtitle: "Maak kontak. Deel jou wêreld.",
    email: "E-posadres",
    password: "Wagwoord",
    confirmPassword: "Bevestig wagwoord",
    fullName: "Volle naam",
    username: "Gebruikersnaam",
    birthdate: "Geboortedatum",
    profilePicture: "Profielfoto",
    login: "Teken in",
    signup: "Registreer",
    createAccount: "Skep rekening",
    forgot: "Wagwoord vergeet?",
    noAccount: "Het jy nie 'n rekening nie?",
    haveAccount: "Het jy reeds 'n rekening?",
    google: "Gaan voort met Google",
    emailPlaceholder: "Tik jou e-posadres",
    passwordPlaceholder: "Tik jou wagwoord",
    confirmPlaceholder: "Tik jou wagwoord weer",
    fullNamePlaceholder: "Tik jou volle naam",
    usernamePlaceholder: "Kies 'n gebruikersnaam",
    createPassword: "Skep 'n wagwoord",
    checkEmail: "Kyk na jou e-pos om te bevestig.",
    passwordMismatch: "Wagwoorde stem nie ooreen nie.",
    invalidBirthdate: "Voer 'n geldige geboortedatum in.",
    loginSuccess: "Suksesvol aangemeld.",
    loading: "Wag asseblief..."
  },

  ha: {
    name: "Hausa",
    subtitle: "Haɗu da mutane. Raba duniyarka.",
    email: "Adireshin imel",
    password: "Kalmar sirri",
    confirmPassword: "Tabbatar da kalmar sirri",
    fullName: "Cikakken suna",
    username: "Sunan mai amfani",
    birthdate: "Ranar haihuwa",
    profilePicture: "Hoton bayanin martaba",
    login: "Shiga",
    signup: "Yi rajista",
    createAccount: "Ƙirƙiri asusu",
    forgot: "Ka manta kalmar sirri?",
    noAccount: "Ba ka da asusu?",
    haveAccount: "Kana da asusu?",
    google: "Ci gaba da Google",
    emailPlaceholder: "Shigar da imel ɗinka",
    passwordPlaceholder: "Shigar da kalmar sirri",
    confirmPlaceholder: "Sake shigar da kalmar sirri",
    fullNamePlaceholder: "Shigar da cikakken sunanka",
    usernamePlaceholder: "Zaɓi sunan mai amfani",
    createPassword: "Ƙirƙiri kalmar sirri",
    checkEmail: "Duba imel ɗinka don tabbatarwa.",
    passwordMismatch: "Kalmomin sirri ba su dace ba.",
    invalidBirthdate: "Shigar da ranar haihuwa daidai.",
    loginSuccess: "An shiga cikin nasara.",
    loading: "Don Allah jira..."
  },

  yo: {
    name: "Yorùbá",
    subtitle: "Pàdé àwọn ènìyàn. Pín ayé rẹ.",
    email: "Àdírẹ́sì ìméèlì",
    password: "Ọ̀rọ̀ aṣínà",
    confirmPassword: "Jẹ́rìí ọ̀rọ̀ aṣínà",
    fullName: "Orúkọ kíkún",
    username: "Orúkọ aṣàmúlò",
    birthdate: "Ọjọ́ ìbí",
    profilePicture: "Àwòrán profaili",
    login: "Wọlé",
    signup: "Forúkọ sílẹ̀",
    createAccount: "Ṣẹ̀dá àkáǹtì",
    forgot: "Gbàgbé ọ̀rọ̀ aṣínà?",
    noAccount: "O kò ní àkáǹtì?",
    haveAccount: "O ti ní àkáǹtì?",
    google: "Tẹ̀síwájú pẹ̀lú Google",
    emailPlaceholder: "Tẹ ìméèlì rẹ",
    passwordPlaceholder: "Tẹ ọ̀rọ̀ aṣínà rẹ",
    confirmPlaceholder: "Tún tẹ ọ̀rọ̀ aṣínà",
    fullNamePlaceholder: "Tẹ orúkọ rẹ kíkún",
    usernamePlaceholder: "Yan orúkọ aṣàmúlò",
    createPassword: "Ṣẹ̀dá ọ̀rọ̀ aṣínà",
    checkEmail: "Ṣàyẹ̀wò ìméèlì rẹ fún ìmúdájú.",
    passwordMismatch: "Àwọn ọ̀rọ̀ aṣínà kò bá ara wọn mu.",
    invalidBirthdate: "Tẹ ọjọ́ ìbí tó tọ́.",
    loginSuccess: "O ti wọlé dáadáa.",
    loading: "Jọ̀wọ́ dúró..."
  },

  ig: {
    name: "Igbo",
    subtitle: "Soro na ndị mmadụ. Kekọrịta ụwa gị.",
    email: "Adreesị ozi-e",
    password: "Okwuntughe",
    confirmPassword: "Kwenye okwuntughe",
    fullName: "Aha zuru ezu",
    username: "Aha onye ọrụ",
    birthdate: "Ụbọchị ọmụmụ",
    profilePicture: "Foto profaịlụ",
    login: "Banye",
    signup: "Debanye aha",
    createAccount: "Mepụta akaụntụ",
    forgot: "Chefuru okwuntughe?",
    noAccount: "Ị nweghị akaụntụ?",
    haveAccount: "Ị nwere akaụntụ?",
    google: "Gaa n'ihu na Google",
    emailPlaceholder: "Tinye ozi-e gị",
    passwordPlaceholder: "Tinye okwuntughe gị",
    confirmPlaceholder: "Tinye okwuntughe ọzọ",
    fullNamePlaceholder: "Tinye aha gị zuru ezu",
    usernamePlaceholder: "Họrọ aha onye ọrụ",
    createPassword: "Mepụta okwuntughe",
    checkEmail: "Lelee ozi-e gị iji kwenye.",
    passwordMismatch: "Okwuntughe ndị ahụ adabaghị.",
    invalidBirthdate: "Tinye ụbọchị ọmụmụ ziri ezi.",
    loginSuccess: "Ị banyere nke ọma.",
    loading: "Biko chere..."
  },

  am: {
    name: "Amharic",
    subtitle: "ከሰዎች ጋር ይገናኙ። ዓለምዎን ያጋሩ።",
    email: "ኢሜይል",
    password: "የይለፍ ቃል",
    confirmPassword: "የይለፍ ቃል ያረጋግጡ",
    fullName: "ሙሉ ስም",
    username: "የተጠቃሚ ስም",
    birthdate: "የትውልድ ቀን",
    profilePicture: "የመገለጫ ፎቶ",
    login: "ግባ",
    signup: "ይመዝገቡ",
    createAccount: "መለያ ይፍጠሩ",
    forgot: "የይለፍ ቃል ረሱ?",
    noAccount: "መለያ የለዎትም?",
    haveAccount: "መለያ አለዎት?",
    google: "በGoogle ይቀጥሉ",
    emailPlaceholder: "ኢሜይል ያስገቡ",
    passwordPlaceholder: "የይለፍ ቃል ያስገቡ",
    confirmPlaceholder: "የይለፍ ቃል እንደገና ያስገቡ",
    fullNamePlaceholder: "ሙሉ ስምዎን ያስገቡ",
    usernamePlaceholder: "የተጠቃሚ ስም ይምረጡ",
    createPassword: "የይለፍ ቃል ይፍጠሩ",
    checkEmail: "ለማረጋገጥ ኢሜይልዎን ይመልከቱ።",
    passwordMismatch: "የይለፍ ቃሎቹ አይዛመዱም።",
    invalidBirthdate: "ትክክለኛ የትውልድ ቀን ያስገቡ።",
    loginSuccess: "በተሳካ ሁኔታ ገብተዋል።",
    loading: "እባክዎ ይጠብቁ..."
  },

  so: {
    name: "Somali",
    subtitle: "La xiriir dadka. La wadaag adduunkaaga.",
    email: "Cinwaanka iimaylka",
    password: "Furaha sirta",
    confirmPassword: "Xaqiiji furaha sirta",
    fullName: "Magaca oo buuxa",
    username: "Magaca isticmaalaha",
    birthdate: "Taariikhda dhalashada",
    profilePicture: "Sawirka astaanta",
    login: "Gal",
    signup: "Is diiwaangeli",
    createAccount: "Samee akoon",
    forgot: "Ma illowday furaha sirta?",
    noAccount: "Akoon ma lihid?",
    haveAccount: "Akoon ma leedahay?",
    google: "Ku sii wad Google",
    emailPlaceholder: "Geli iimaylkaaga",
    passwordPlaceholder: "Geli furaha sirta",
    confirmPlaceholder: "Mar kale geli furaha sirta",
    fullNamePlaceholder: "Geli magacaaga oo buuxa",
    usernamePlaceholder: "Dooro magaca isticmaalaha",
    createPassword: "Samee furaha sirta",
    checkEmail: "Hubi iimaylkaaga si aad u xaqiijiso.",
    passwordMismatch: "Furayaasha sirta isma laha.",
    invalidBirthdate: "Geli taariikh dhalasho oo sax ah.",
    loginSuccess: "Waad gashay.",
    loading: "Fadlan sug..."
  },

  om: {
    name: "Oromo",
    subtitle: "Namoota waliin wal qunnami. Addunyaa kee qoodi.",
    email: "Teessoo imeelii",
    password: "Jecha icciitii",
    confirmPassword: "Jecha icciitii mirkaneessi",
    fullName: "Maqaa guutuu",
    username: "Maqaa fayyadamaa",
    birthdate: "Guyyaa dhalootaa",
    profilePicture: "Suuraa piroofaayilii",
    login: "Seeni",
    signup: "Galmaa'i",
    createAccount: "Herrega uumi",
    forgot: "Jecha icciitii dagatte?",
    noAccount: "Herrega hin qabduu?",
    haveAccount: "Herrega qabdaa?",
    google: "Google waliin itti fufi",
    emailPlaceholder: "Imeelii kee galchi",
    passwordPlaceholder: "Jecha icciitii galchi",
    confirmPlaceholder: "Jecha icciitii irra deebi'i",
    fullNamePlaceholder: "Maqaa kee guutuu galchi",
    usernamePlaceholder: "Maqaa fayyadamaa filadhu",
    createPassword: "Jecha icciitii uumi",
    checkEmail: "Mirkaneessuuf imeelii kee ilaali.",
    passwordMismatch: "Jechoonni icciitii wal hin siman.",
    invalidBirthdate: "Guyyaa dhalootaa sirrii galchi.",
    loginSuccess: "Milkaa'inaan seente.",
    loading: "Maaloo eegi..."
  },

  ar: {
    name: "Arabic",
    subtitle: "تواصل مع الناس وشارك عالمك.",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    confirmPassword: "تأكيد كلمة المرور",
    fullName: "الاسم الكامل",
    username: "اسم المستخدم",
    birthdate: "تاريخ الميلاد",
    profilePicture: "الصورة الشخصية",
    login: "تسجيل الدخول",
    signup: "إنشاء حساب",
    createAccount: "إنشاء حساب جديد",
    forgot: "هل نسيت كلمة المرور؟",
    noAccount: "ليس لديك حساب؟",
    haveAccount: "لديك حساب بالفعل؟",
    google: "المتابعة باستخدام Google",
    emailPlaceholder: "أدخل بريدك الإلكتروني",
    passwordPlaceholder: "أدخل كلمة المرور",
    confirmPlaceholder: "أعد إدخال كلمة المرور",
    fullNamePlaceholder: "أدخل اسمك الكامل",
    usernamePlaceholder: "اختر اسم مستخدم",
    createPassword: "أنشئ كلمة مرور",
    checkEmail: "تحقق من بريدك الإلكتروني للتأكيد.",
    passwordMismatch: "كلمتا المرور غير متطابقتين.",
    invalidBirthdate: "أدخل تاريخ ميلاد صحيحًا.",
    loginSuccess: "تم تسجيل الدخول بنجاح.",
    loading: "يرجى الانتظار..."
  },

  fr: {
    name: "Français",
    subtitle: "Connectez-vous. Partagez votre monde.",
    email: "Adresse e-mail",
    password: "Mot de passe",
    confirmPassword: "Confirmer le mot de passe",
    fullName: "Nom complet",
    username: "Nom d'utilisateur",
    birthdate: "Date de naissance",
    profilePicture: "Photo de profil",
    login: "Connexion",
    signup: "S'inscrire",
    createAccount: "Créer un compte",
    forgot: "Mot de passe oublié ?",
    noAccount: "Pas encore de compte ?",
    haveAccount: "Vous avez déjà un compte ?",
    google: "Continuer avec Google",
    emailPlaceholder: "Entrez votre adresse e-mail",
    passwordPlaceholder: "Entrez votre mot de passe",
    confirmPlaceholder: "Saisissez à nouveau le mot de passe",
    fullNamePlaceholder: "Entrez votre nom complet",
    usernamePlaceholder: "Choisissez un nom d'utilisateur",
    createPassword: "Créez un mot de passe",
    checkEmail: "Consultez votre e-mail pour confirmer.",
    passwordMismatch: "Les mots de passe ne correspondent pas.",
    invalidBirthdate: "Entrez une date de naissance valide.",
    loginSuccess: "Connexion réussie.",
    loading: "Veuillez patienter..."
  },

  pt: {
    name: "Português",
    subtitle: "Conecte-se com pessoas. Compartilhe seu mundo.",
    email: "Endereço de e-mail",
    password: "Senha",
    confirmPassword: "Confirmar senha",
    fullName: "Nome completo",
    username: "Nome de usuário",
    birthdate: "Data de nascimento",
    profilePicture: "Foto de perfil",
    login: "Entrar",
    signup: "Cadastrar",
    createAccount: "Criar conta",
    forgot: "Esqueceu a senha?",
    noAccount: "Não tem uma conta?",
    haveAccount: "Já tem uma conta?",
    google: "Continuar com Google",
    emailPlaceholder: "Digite seu e-mail",
    passwordPlaceholder: "Digite sua senha",
    confirmPlaceholder: "Digite a senha novamente",
    fullNamePlaceholder: "Digite seu nome completo",
    usernamePlaceholder: "Escolha um nome de usuário",
    createPassword: "Crie uma senha",
    checkEmail: "Verifique seu e-mail para confirmar.",
    passwordMismatch: "As senhas não correspondem.",
    invalidBirthdate: "Digite uma data de nascimento válida.",
    loginSuccess: "Login realizado com sucesso.",
    loading: "Aguarde..."
  },

  sn: {
    name: "Shona",
    subtitle: "Sangana nevanhu. Goverana nyika yako.",
    email: "Kero yeemail",
    password: "Pasiwedhi",
    confirmPassword: "Simbisa pasiwedhi",
    fullName: "Zita rizere",
    username: "Zita remushandisi",
    birthdate: "Zuva rekuzvarwa",
    profilePicture: "Mufananidzo weprofile",
    login: "Pinda",
    signup: "Nyoresa",
    createAccount: "Gadzira account",
    forgot: "Wakanganwa pasiwedhi?",
    noAccount: "Hauna account here?",
    haveAccount: "Watova neaccount here?",
    google: "Enderera neGoogle",
    emailPlaceholder: "Isa email yako",
    passwordPlaceholder: "Isa pasiwedhi yako",
    confirmPlaceholder: "Dzokorora pasiwedhi",
    fullNamePlaceholder: "Isa zita rako rizere",
    usernamePlaceholder: "Sarudza zita remushandisi",
    createPassword: "Gadzira pasiwedhi",
    checkEmail: "Tarisa email yako kuti usimbise.",
    passwordMismatch: "Mapassword haana kufanana.",
    invalidBirthdate: "Isa zuva rekuzvarwa rakarurama.",
    loginSuccess: "Wapinda zvakanaka.",
    loading: "Ndapota mira..."
  },

  rw: {
    name: "Kinyarwanda",
    subtitle: "Huza n'abantu. Sangiza abandi ibyawe.",
    email: "Imeyili",
    password: "Ijambo ry'ibanga",
    confirmPassword: "Emeza ijambo ry'ibanga",
    fullName: "Amazina yose",
    username: "Izina ukoresha",
    birthdate: "Itariki y'amavuko",
    profilePicture: "Ifoto y'umwirondoro",
    login: "Injira",
    signup: "Iyandikishe",
    createAccount: "Fungura konti",
    forgot: "Wibagiwe ijambo ry'ibanga?",
    noAccount: "Nta konti ufite?",
    haveAccount: "Usanzwe ufite konti?",
    google: "Komeza ukoresheje Google",
    emailPlaceholder: "Andika imeyili yawe",
    passwordPlaceholder: "Andika ijambo ry'ibanga",
    confirmPlaceholder: "Ongera wandike ijambo ry'ibanga",
    fullNamePlaceholder: "Andika amazina yawe yose",
    usernamePlaceholder: "Hitamo izina ukoresha",
    createPassword: "Shyiraho ijambo ry'ibanga",
    checkEmail: "Reba imeyili yawe kugira ngo wemeze.",
    passwordMismatch: "Amagambo y'ibanga ntahura.",
    invalidBirthdate: "Andika itariki y'amavuko nyayo.",
    loginSuccess: "Winjiye neza.",
    loading: "Tegereza gato..."
  },

  ln: {
    name: "Lingala",
    subtitle: "Sangana na bato. Kabola mokili na yo.",
    email: "Email",
    password: "Mot de passe",
    confirmPassword: "Tala lisusu mot de passe",
    fullName: "Kombo mobimba",
    username: "Kombo ya mosaleli",
    birthdate: "Mokolo ya mbotama",
    profilePicture: "Foto ya profil",
    login: "Kota",
    signup: "Fungola compte",
    createAccount: "Sala compte",
    forgot: "Obosani mot de passe?",
    noAccount: "Ozali na compte te?",
    haveAccount: "Ozali na compte?",
    google: "Koba na Google",
    emailPlaceholder: "Komisa email na yo",
    passwordPlaceholder: "Komisa mot de passe na yo",
    confirmPlaceholder: "Komisa lisusu mot de passe",
    fullNamePlaceholder: "Komisa kombo na yo mobimba",
    usernamePlaceholder: "Pona kombo ya mosaleli",
    createPassword: "Sala mot de passe",
    checkEmail: "Tala email na yo mpo na kondimisa.",
    passwordMismatch: "Ba mot de passe ekokani te.",
    invalidBirthdate: "Komisa mokolo ya mbotama ya solo.",
    loginSuccess: "Okoti malamu.",
    loading: "Zela mwa moke..."
  },

  st: {
    name: "Sesotho",
    subtitle: "Kopana le batho. Arolelana lefatshe la hao.",
    email: "Aterese ya imeile",
    password: "Lekunutu",
    confirmPassword: "Netefatsa lekunutu",
    fullName: "Lebitso le felletseng",
    username: "Lebitso la mosebedisi",
    birthdate: "Letsatsi la tswalo",
    profilePicture: "Setshwantsho sa profaele",
    login: "Kena",
    signup: "Ingolise",
    createAccount: "Theha akhaonto",
    forgot: "O lebetse lekunutu?",
    noAccount: "Ha o na akhaonto?",
    haveAccount: "O se o na le akhaonto?",
    google: "Tswela pele ka Google",
    emailPlaceholder: "Kenya imeile ya hao",
    passwordPlaceholder: "Kenya lekunutu la hao",
    confirmPlaceholder: "Kenya lekunutu hape",
    fullNamePlaceholder: "Kenya lebitso la hao le felletseng",
    usernamePlaceholder: "Kgetha lebitso la mosebedisi",
    createPassword: "Theha lekunutu",
    checkEmail: "Sheba imeile ya hao ho netefatsa.",
    passwordMismatch: "Mantswe a sephiri ha a tshwane.",
    invalidBirthdate: "Kenya letsatsi le nepahetseng la tswalo.",
    loginSuccess: "O kene ka katleho.",
    loading: "Ka kopo ema..."
  },

  tn: {
    name: "Setswana",
    subtitle: "Golagana le batho. Abelana lefatshe la gago.",
    email: "Aterese ya imeile",
    password: "Lefoko la sephiri",
    confirmPassword: "Netefatsa lefoko la sephiri",
    fullName: "Maina a a feletseng",
    username: "Leina la modirisi",
    birthdate: "Letsatsi la botsalo",
    profilePicture: "Setshwantsho sa profaele",
    login: "Tsena",
    signup: "Ikwadise",
    createAccount: "Tlhama akhaonto",
    forgot: "O lebetse lefoko la sephiri?",
    noAccount: "Ga o na akhaonto?",
    haveAccount: "A o setse o na le akhaonto?",
    google: "Tswelela ka Google",
    emailPlaceholder: "Tsenya imeile ya gago",
    passwordPlaceholder: "Tsenya lefoko la sephiri",
    confirmPlaceholder: "Tsenya lefoko la sephiri gape",
    fullNamePlaceholder: "Tsenya maina a gago a a feletseng",
    usernamePlaceholder: "Tlhopha leina la modirisi",
    createPassword: "Tlhama lefoko la sephiri",
    checkEmail: "Leba imeile ya gago go netefatsa.",
    passwordMismatch: "Mafoko a sephiri ga a tshwane.",
    invalidBirthdate: "Tsenya letsatsi le le siameng la botsalo.",
    loginSuccess: "O tsene ka katlego.",
    loading: "Tsweetswee leta..."
  }

};


/* ==========================================
   LANGUAGE ENGINE
   ========================================== */

(function () {
  "use strict";

  function getTranslation(language, key) {
    const selected = COME_HERE_LANGUAGES[language] ||
                     COME_HERE_LANGUAGES.en;

    return selected[key] ||
           COME_HERE_LANGUAGES.en[key] ||
           key;
  }

  function applyLanguage(language) {
    if (!COME_HERE_LANGUAGES[language]) {
      language = "en";
    }

    document.documentElement.lang = language;

    // Text content: data-i18n="login"
    document.querySelectorAll("[data-i18n]").forEach(element => {
      const key = element.getAttribute("data-i18n");
      element.textContent = getTranslation(language, key);
    });

    // Placeholders: data-i18n-placeholder="emailPlaceholder"
    document.querySelectorAll("[data-i18n-placeholder]").forEach(element => {
      const key = element.getAttribute("data-i18n-placeholder");
      element.placeholder = getTranslation(language, key);
    });

    // Labels and accessible descriptions
    document.querySelectorAll("[data-i18n-title]").forEach(element => {
      const key = element.getAttribute("data-i18n-title");
      element.title = getTranslation(language, key);
    });

    document.querySelectorAll("[data-i18n-aria]").forEach(element => {
      const key = element.getAttribute("data-i18n-aria");
      element.setAttribute(
        "aria-label",
        getTranslation(language, key)
      );
    });

    // Update the language selector
    const selector = document.getElementById("language");
    if (selector) selector.value = language;

    try {
      localStorage.setItem("comeHereLanguage", language);
    } catch (error) {
      // Language still works if browser storage is unavailable.
    }

    window.currentComeHereLanguage = language;

    document.dispatchEvent(
      new CustomEvent("comehere:languageChanged", {
        detail: { language }
      })
    );
  }

  function initializeLanguage() {
    const selector = document.getElementById("language");

    let savedLanguage = "en";

    try {
      savedLanguage =
        localStorage.getItem("comeHereLanguage") || "en";
    } catch (error) {}

    if (!COME_HERE_LANGUAGES[savedLanguage]) {
      savedLanguage = "en";
    }

    if (selector) {
      selector.addEventListener("change", function () {
        applyLanguage(this.value);
      });
    }

    applyLanguage(savedLanguage);
  }

  // Public functions for other app files
  window.ComeHereLanguage = {
    languages: COME_HERE_LANGUAGES,
    set: applyLanguage,
    get: getTranslation,
    current: function () {
      return window.currentComeHereLanguage || "en";
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initializeLanguage
    );
  } else {
    initializeLanguage();
  }

})();

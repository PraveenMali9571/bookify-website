# Bookify Logistics — Environment Variables & Credentials Setup Guide
## (पर्यावरण चर और क्रेडेंशियल्स सेटअप की पूरी चरणबद्ध गाइड)

यह गाइड आपको Bookify वेबसाइट और API के लिए आवश्यक सभी क्रेडेंशियल्स प्राप्त करने, उन्हें `.env` फ़ाइल में सही प्रारूप में दर्ज करने और सिस्टम को सफलतापूर्वक चलाने के लिए संपूर्ण जानकारी प्रदान करती है।

---

## 1. Environment Files Overview (फ़ाइलों का विवरण)

प्रोजेक्ट में पर्यावरण चर (Environment Variables) 3 स्तरों पर मौजूद हैं:

| फ़ाइल पाथ | उद्देश्य | मुख्य विवरण |
|---|---|---|
| `Bookify-website/.env` | रूट मास्टर कॉन्फ़िगरेशन | पूरे मोनोरेपो का मुख्य पर्यावरण चर |
| `Bookify-website/apps/api/.env` | एक्सप्रेस बैकएंड API | MongoDB, JWT, Google Sheets, Carrier Flags |
| `Bookify-website/apps/web/.env.local` | नेक्स्ट.जेएस फ्रंटएंड | API URL, WhatsApp नंबर्स, डोमेन |

---

## 2. All Required Credentials Matrix (सभी क्रेडेंशियल्स की सूची)

| चर का नाम (Key) | उदाहरण / डिफ़ॉल्ट | विवरण | कहां से प्राप्त करें |
|---|---|---|---|
| `PORT` | `5000` | बैकएंड सर्वर पोर्ट | डिफ़ॉल्ट 5000 रखें |
| `NODE_ENV` | `development` / `production` | वातावरण मोड | स्थानीय कार्य हेतु development |
| `CORS_ORIGIN` | `http://localhost:3000` | फ्रंटएंड URL | प्रोडक्शन में डोमेन (`https://bookify.in`) |
| `MONGODB_URI` | `mongodb+srv://...` | डेटाबेस कनेक्शन स्ट्रिंग | **MongoDB Atlas** से (नीचे स्टेप 3 देखें) |
| `JWT_SECRET` | 64-अक्षरों की सुरक्षित स्ट्रिंग | एडमिन टोकन एन्क्रिप्शन | **OpenSSL** से (नीचे स्टेप 4 देखें) |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | `xxx@proj.iam.gserviceaccount.com` | गूगल क्लाउड सर्विस अकाउंट | **Google Cloud Console** (नीचे स्टेप 5 देखें) |
| `GOOGLE_PRIVATE_KEY` | `"-----BEGIN PRIVATE KEY-----\n..."` | सर्विस अकाउंट की RSA प्राइवेट की | **Google Cloud JSON Key** (नीचे स्टेप 5 देखें) |
| `GOOGLE_SPREADSHEET_ID` | `1BxiMVs0XRA5n...` | रिपोर्टिंग गूगल शीट की ID | **Google Sheet URL** से (नीचे स्टेप 5 देखें) |
| `ENABLE_INDIA_POST_INTEGRATION` | `false` | इंडिया पोस्ट इंटीग्रेशन फ्लैग | अनुबंध सत्यापन के बाद ही `true` करें |
| `ENABLE_RAILWAY_INTEGRATION` | `false` | रेलवे पार्सल इंटीग्रेशन फ्लैग | अनुबंध सत्यापन के बाद ही `true` करें |
| `NEXT_PUBLIC_API_URL` | `http://localhost:5000/api/v1` | बैकएंड REST API का सार्वजनिक URL | बैकएंड सर्वर पता |
| `NEXT_PUBLIC_WHATSAPP_NUMBER_1` | `9571612594` | बुकिफाई समन्वयक 1 का व्हाट्सएप नंबर | आधिकारिक नंबर |
| `NEXT_PUBLIC_WHATSAPP_NUMBER_2` | `9166882968` | बुकिफाई समन्वयक 2 का व्हाट्सएप नंबर | आधिकारिक नंबर |

---

## 3. MongoDB Atlas सेटअप करने की चरणबद्ध विधि (Step-by-Step)

MongoDB में बुकिंग, ग्राहक, लीड्स, दरें (Pricing Rules) और ब्लॉग्स सुरक्षित रहते हैं।

### चरण 1: MongoDB Atlas खाता बनाएं
1. [https://www.mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) पर जाएं।
2. **Sign Up** करें (Google खाते से भी लॉगिन कर सकते हैं)।

### चरण 2: मुफ़्त क्लस्टर (Free Cluster) बनाएं
1. **Create Deployment** पर क्लिक करें।
2. **M0 Free** (Shared) विकल्प चुनें।
3. प्रोवाइडर में **AWS** और क्षेत्र में **ap-south-1 (Mumbai)** चुनें (यह उदयपुर के सबसे निकट है)।
4. **Create** पर क्लिक करें।

### चरण 3: डेटाबेस यूज़र और पासवर्ड बनाएं
1. **Security** → **Database Access** पर जाएं।
2. **Add New Database User** पर क्लिक करें।
3. **Authentication Method**: Password चुनें।
4. यूज़रनेम दर्ज करें: जैसे `bookify_admin`
5. पासवर्ड जनरेट करें या कोई सुरक्षित पासवर्ड दर्ज करें: जैसे `BookifyDbPass2026!`
6. **User Privileges**: `Read and write to any database` चुनें।
7. **Add User** पर क्लिक करें।

### चरण 4: नेटवर्क एक्सेस (IP Whitelist) सेट करें
1. **Security** → **Network Access** पर जाएं।
2. **Add IP Address** पर क्लिक करें।
3. विकास (Development) के लिए: **Allow Access from Anywhere** (`0.0.0.0/0`) चुनें।
4. **Confirm** पर क्लिक करें।

### चरण 5: Connection String प्राप्त करके `.env` में डालें
1. **Deployments** → **Database** पर जाएं और क्लस्टर के पास **Connect** बटन दबाएं।
2. **Drivers** (Node.js) चुनें।
3. आपको इस प्रकार की स्ट्रिंग मिलेगी:
   ```text
   mongodb+srv://bookify_admin:<password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
   ```
4. `<password>` को अपने वास्तविक पासवर्ड से बदलें और अंत में डेटाबेस का नाम `/bookify_production` या `/bookify_dev` जोड़ें:
   ```env
   MONGODB_URI=mongodb+srv://bookify_admin:BookifyDbPass2026!@cluster0.abcde.mongodb.net/bookify_prod?retryWrites=true&w=majority
   ```
5. इसे `Bookify-website/.env` तथा `apps/api/.env` में पेस्ट करें।

---

## 4. JWT Secret जनरेट करने की विधि (Step-by-Step)

यह सीक्रेट एडमिन और ऑपरेशन्स टीम के लॉगिन टोकन (JWT) को डिजिटल रूप से साइन और एन्क्रिप्ट करता है।

### जनरेट करने का तरीका:
अपने टर्मिनल में निम्न कमांड चलाएं:
```bash
openssl rand -base64 32
```
आउटपुट का उदाहरण:
```text
k9wM+7f2GZp8XyT1v9aL0bC3dE4fG5hI6jK7lM8nO9p=
```
इसे `.env` में डालें:
```env
JWT_SECRET=k9wM+7f2GZp8XyT1v9aL0bC3dE4fG5hI6jK7lM8nO9p=
```

---

## 5. Google Cloud Service Account और Google Sheets API सेटअप (Step-by-Step)

Bookify में ग्राहक की बुकिंग और लीड्स स्वचालित रूप से बैकग्राउंड में Google Sheets में सिंक होती हैं।

### चरण 1: Google Cloud Project बनाएं
1. [https://console.cloud.google.com/](https://console.cloud.google.com/) पर जाएं।
2. ऊपर प्रोजेक्ट सेलेक्टर पर क्लिक करें और **New Project** बनाएं।
3. प्रोजेक्ट का नाम रखें: `Bookify-Logistics` और **Create** दबाएं।

### चरण 2: Google Sheets API सक्षम करें
1. सर्च बार में लिखें: `Google Sheets API`
2. परिणाम में **Google Sheets API** पर क्लिक करें और **Enable** (सक्षम करें) बटन दबाएं।

### चरण 3: Service Account (सेवा खाता) बनाएं
1. बाईं ओर मेनू से **IAM & Admin** → **Service Accounts** पर जाएं।
2. ऊपर **Create Service Account** पर क्लिक करें।
3. Service account name: `bookify-sheets-sync`
4. **Create and Continue** दबाएं।
5. Role: `Project` → `Editor` चुनें।
6. **Done** पर क्लिक करें।

### चरण 4: Service Account Key (JSON फ़ाइल) डाउनलोड करें
1. बनाई गई सर्विस अकाउंट के ईमेल पर क्लिक करें (उदा. `bookify-sheets-sync@bookify-logistics.iam.gserviceaccount.com`)।
2. **Keys** टैब पर जाएं।
3. **Add Key** → **Create new key** पर क्लिक करें।
4. **JSON** चुनें और **Create** दबाएं।
5. एक `.json` फ़ाइल आपके कंप्यूटर पर डाउनलोड हो जाएगी।

### चरण 5: JSON फ़ाइल से क्रेडेंशियल्स निकालें
डाउनलोड हुई JSON फ़ाइल को किसी टेक्स्ट एडिटर में खोलें। उसमें ये दो मुख्य फ़ील्ड्स होंगे:
- `"client_email"`: इसे कॉपी करके `GOOGLE_SERVICE_ACCOUNT_EMAIL` में डालें:
  ```env
  GOOGLE_SERVICE_ACCOUNT_EMAIL=bookify-sheets-sync@bookify-logistics.iam.gserviceaccount.com
  ```
- `"private_key"`: इसे कॉपी करें (ध्यान रहे कि यह `-----BEGIN PRIVATE KEY-----\n...` से शुरू होती है)। इसे कोट्स (`"..."`) के अंदर रखें:
  ```env
  GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC...\n-----END PRIVATE KEY-----\n"
  ```

### चरण 6: Google Sheet बनाएं और शेयर करें
1. [https://sheets.google.com](https://sheets.google.com) पर जाएं और नई स्प्रेडशीट बनाएं।
2. स्प्रेडशीट का नाम रखें: `Bookify Operations Master`
3. नीचे टैब्स (वर्कशीट) बनाएं (पूरी तरह नाम मेल खाने चाहिए):
   - `Bookings`
   - `Customers`
   - `Website Leads`
   - `Business Enquiries`
   - `Pickup Requests`
   - `Payments`
   - `Daily Reports`
4. **सबसे महत्वपूर्ण कदम:** ऊपर दाईं ओर **Share** (साझा करें) बटन पर क्लिक करें।
5. अपने Service Account का ईमेल (`bookify-sheets-sync@bookify-logistics.iam.gserviceaccount.com`) डालें।
6. रोल को **Editor** रखें और **Send / Share** कर दें। (यदि आप शेयर नहीं करेंगे तो API अनुमति नहीं देगा!)
7. अपनी Google Sheet के URL से ID निकालें:
   ```text
   https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit
                                          ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
   ```
8. इस ID को `.env` में दर्ज करें:
   ```env
   GOOGLE_SPREADSHEET_ID=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms
   ```

---

## 6. कैरियर इंटीग्रेशन सत्यापन नियम (Carrier Verification Rules)

1. **इंडिया पोस्ट (India Post):**
   - जब तक इंडिया पोस्ट से आधिकारिक लिखित अनुबंध और API क्रेडेंशियल्स प्राप्त न हों, तब तक `ENABLE_INDIA_POST_INTEGRATION=false` ही रहेगा।
   - वेबसाइट पर अनधिकृत दावा प्रकाशित नहीं किया जाएगा।
2. **भारतीय रेलवे (Indian Railways PMS):**
   - जब तक उदयपुर सिटी रेलवे स्टेशन पार्सल कार्यालय से बल्क कार्गो व्यवस्था सत्यापित न हो, तब तक `ENABLE_RAILWAY_INTEGRATION=false` रहेगा।

---

## 7. डिफ़ॉल्ट एडमिन क्रेडेंशियल्स (Initial Admin Access)

डेटाबेस शुरू होने पर सिस्टम में निम्न सुपर एडमिन खाता स्वतः बन जाता है:

- **लॉगिन URL:** [http://localhost:3000/admin/login](http://localhost:3000/admin/login)
- **Email:** `admin@bookify.in`
- **Password:** `BookifyAdmin@2026`
- **अनुमतियां:** सम्पूर्ण एडमिन, पार्सल बुकिंग प्रबंधन, गोपनीय रिटेल दर चार्ट, और लीड्स एक्सेस।

*(नोट: उत्पादन परिवेश में जाने के बाद कृपया इस पासवर्ड को तत्काल बदल लें।)*

---

## 8. प्रोजेक्ट को चलाने के कमांड (How to Run the Project)

### मोनोरेपो में सब कुछ एक साथ चलाना:
```bash
# 1. रूट डायरेक्टरी में जाएं
cd /home/praveenmali/Documents/postofficefranchise/Bookify-website

# 2. बैकएंड API चलाएं (पोर्ट 5000)
npm run dev:api

# 3. दूसरे टर्मिनल में फ्रंटएंड चलाएं (पोर्ट 3000)
npm run dev:web
```

### महत्वपूर्ण यूआरएल:
- **वेबसाइट (पब्लिक):** [http://localhost:3000](http://localhost:3000)
- **पार्सल बुकिंग फॉर्म:** [http://localhost:3000/booking](http://localhost:3000/booking)
- **गोपनीय एडमिन कंसोल:** [http://localhost:3000/admin](http://localhost:3000/admin)
- **बैकएंड API हेल्थ चेक:** [http://localhost:5000/health](http://localhost:5000/health)


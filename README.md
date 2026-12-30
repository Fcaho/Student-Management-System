# Student Management System — Mobile Application Development

**Prepared for Muhammad Jawad | Android Java + XML + WebView**

An offline-first Android app for the project demonstration. It uses an original HTML/CSS/JavaScript interface in Android WebView, with Java SharedPreferences for saving student records and attendance. A separate online WebView and a live REST GET example demonstrate Internet access.

## 1. Android Studio mein kaise run karein

1. ZIP ko **Extract All** karein. Extracted `StudentManagementSystem` folder open karein (jahan `settings.gradle` aur `gradlew.bat` hain).
2. Android Studio → **File → Open** → isi project folder ko select karein.
3. First time Gradle Sync ke liye internet on rakhein. Agar SDK 35 missing ho, Android Studio → **Tools → SDK Manager** → Android 15 (API 35) install karein. Project Gradle 8.9 + Android Gradle Plugin 8.7.3 use karta hai. Gradle JDK 17 or Android Studio ka compatible embedded JDK 21 select karein (Settings → Build, Execution, Deployment → Build Tools → Gradle).
4. Gradle Sync finish hone dein. **Device Manager** mein existing emulator select/start karein, ya Android phone par USB debugging enable karein.
5. Toolbar mein `app` select karein aur green **Run ▶** press karein.
6. App first open par five fictional student examples dikhaye gi. Aap apna student add karke demo kar sakte hain.

**If first sync errors:** Internet connection check karein, SDK Manager mein API 35 installed verify karein, Gradle offline mode off rakhein, and make sure the correct root project folder is open. Project build time pe dependencies download hoti hain, but core app works offline after installation.

## 2. Project features

- Dashboard with enrolled student count, departments, attendance, and recent records
- Student directory: add, view, search, filter, edit and delete
- Unique student ID and form validation
- Date-wise attendance: present, absent or unmarked
- Reports: distribution by department and attendance rate
- Native Java SharedPreferences: student and attendance records survive app restarts
- WebView Lab: native toast, online URL, live REST GET, offline JSON/XML/SOAP example formats

All sample student names and emails are fictional. No real student records are sent to the public REST service.

## 3. Screenshot / course topics

| Topic | File / implementation |
|---|---|
| Add WebView in XML | `app/src/main/res/layout/activity_main.xml`: WebView id studentWebView |
| Load URL in WebView | MainActivity: webView.loadUrl(HOME); OnlineActivity: loadUrl("https://example.com/") |
| Get Internet Access | AndroidManifest.xml: android.permission.INTERNET |
| Enable JavaScript | MainActivity: setJavaScriptEnabled(true) |
| Handling page navigation | Actual local HTML hyperlinks and WebViewClient |
| Override URL loading | MainActivity: shouldOverrideUrlLoading() |
| Handle Android Back button | MainActivity: onBackPressed(), webView.canGoBack(), goBack() |
| Loading local pages (assets) | HTML/CSS/JS in app/src/main/assets, served via shouldInterceptRequest at a virtual HTTPS origin. No Internet required. |
| Bind JavaScript with Android | addJavascriptInterface(new AndroidBridge(),"Android"), @JavascriptInterface, Android.showToast() |
| REST / service message formats | Java HttpURLConnection GET to a fixed demo API; local JSON/XML and illustrative SOAP XML response |

The local virtual HTTPS origin lets all local HTML pages share a secure origin. The files are bundled in app assets, not hosted online. The external webpage is isolated in a second WebView with no native bridge.

## 4. Suggested 3-minute demo

1. Open app. Explain dashboard metrics from sample data.
2. Students → Add → enter **Demo Student**, ID **SMS-106**, department and semester → Save.
3. Search by name or ID; edit the student; show the deletion confirmation but cancel if you need the record for the next step.
4. Attendance → choose today → mark present/absent → Save attendance.
5. Reports → show dynamic count/rate. Press Android Back to return to attendance.
6. WebView tab → Test JavaScript binding (native Android Toast).
7. Show JSON and XML, then SOAP local envelope. If internet is available, press Live REST GET; it fetches public example users, not the local records.
8. Tap Load online URL. Show real page, then use Android Back. If network is unavailable, explain Internet permission and show the offline parts.
9. Close and reopen app to demonstrate stored records.

## 5. Viva questions (easy English)

**What is a WebView?** A component that displays web content (HTML, CSS and JavaScript) inside an Android app.

**Why did you use a WebView?** It allows an HTML interface while Java provides Android features such as storage and network access.

**How do you add WebView?** Declare the WebView element inside an XML layout and find it in Java using findViewById.

**What is loadUrl()?** It loads a URL or a packaged HTML page in a WebView.

**How do you get Internet access?** Add the INTERNET permission in AndroidManifest.xml. It is a normal permission, so there is no runtime permission dialog.

**How do you enable JavaScript?** webView.getSettings().setJavaScriptEnabled(true).

**What is WebViewClient?** It lets the app control navigation and how pages/resources are loaded.

**What is shouldOverrideUrlLoading()?** It lets the app decide whether WebView should handle a navigation or whether the app handles it itself.

**How does the Android Back button work?** Check webView.canGoBack(); if true, call webView.goBack(). Otherwise close the Activity normally. An open student form is closed first.

**What is the assets folder?** It contains packaged app files. Here it stores HTML pages, CSS and JavaScript files.

**What is JavaScript binding?** addJavascriptInterface connects a Java object to JavaScript. The @JavascriptInterface annotation exposes specific methods. Our bridge is only available to trusted local content.

**What is SharedPreferences?** A native Android key-value storage mechanism. We store student and attendance information as JSON for persistence.

**What is REST?** An architectural style for communicating with resources, typically using HTTP methods such as GET, POST, PUT and DELETE. Our live example uses GET.

**What is JSON?** A lightweight text format for representing structured data using objects and arrays.

**What is XML?** A text format using opening and closing tags to represent structured information.

**What is SOAP?** An XML-based messaging protocol using an Envelope and Body. This project shows an XML envelope as an example; it does not host a SOAP server.

**Is this a live multi-user database system?** No. It is an offline, single-device demo. Java SharedPreferences stores data locally. The public REST GET is a separate, optional demonstration.

## 6. File structure to explain to teacher

- app/src/main/java/com/jawad/studentmanagement/MainActivity.java — WebView setup, URL handling, native Java bridge, storage, REST GET and Back button
- app/src/main/java/com/jawad/studentmanagement/OnlineActivity.java — external HTTPS webpage in a separate WebView
- app/src/main/res/layout/activity_main.xml — main XML WebView
- app/src/main/res/layout/activity_online.xml — online XML WebView
- app/src/main/AndroidManifest.xml — permission and activity configuration
- app/src/main/assets/*.html — local screens (dashboard, student directory, attendance, reports, WebView lab)
- app/src/main/assets/styles.css — visual design
- app/src/main/assets/app.js — CRUD, validation, attendance and reports; JavaScript bridge calls
- Gradle files and Gradle Wrapper — project configuration and dependencies

Submit the complete ZIP/project if the teacher wants source code. For a code-only submission, include all Java, XML, HTML, CSS and JavaScript files above and the Gradle configuration.

## 7. Optional demo APK

If you received the separate signed demo APK, you can install it on an Android phone for a quick demonstration. Android Studio is still required to edit and explain the source.

The APK was compiled using Android API 35 resources and Android build tools, signed with a test key and signature-verified. The HTML/JavaScript interface was tested in a mobile-sized Chromium browser with a simulated Java bridge: CRUD, duplicate validation, attendance, reporting, page history, local storage, JSON/XML and mock REST response passed. An Android emulator/device was not available for an end-to-end runtime test; run on your device before the presentation. Live network features depend on connectivity.

Important: the optional APK has a separate test-signing key. If Android Studio later reports an incompatible application signature, uninstall the test APK from your phone/emulator before deploying the Studio build. Uninstalling clears locally stored demo records.

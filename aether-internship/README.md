# Aether Internship Log

A running log of tasks, investigations, bugs traced, and fixes completed during my internship at Aether Consulting Services.

---

## 2026-12-29 — Pennant IoT (Angular CRM + .NET API + PostgreSQL)

### 1. Traced "Partial Registration Form" Bug on Device `345` (Century Enka)
- **Symptom:** Opening Century Enka's device (`SerialNoOfIoTDevice = '345'`, `SteamTrapId = 163`, `IoTDeviceId = 118`) on `/device-registration` showed only the top 3 read-only fields (`Serial Number`, `Client - Location`, `SAP Request No`) and hid the rest of the form.
- **Root Cause (Frontend):**
  - The detailed form fields in `device-registration.html` are gated behind `*ngIf="isRegisterDeviceMode"`, which becomes `false` whenever `isAddedOnlyMode` is `true`.
  - `isNewlyAddedOnlyDevice(device)` in `src/app/utils/device-visibility.ts` returns `true` when `isRegistered === false`, **or** when `qrCodeLink` is present **and** `deviceConfigurationId <= 0` **and** both `mqttTopic` and `lastMqttDate` are empty/null (`lastMqttMessage` is not checked).
  - Even though `IsRegistered = true` in the DB, the function never short-circuits to `false` for `isRegistered === true`.
- **Root Cause (Data / Hardware):**
  - Audited all 33 active devices in PostgreSQL: `DeviceConfigurationId` is `0` on every registered device, and the other 29 visible registered devices only show the full form because they have `MqttTopic` (`pennant/iot/temp`) and a `LastMqttDate`.
  - Verified the SQL `LEFT JOIN` across `SteamTrap` (`163`) → `IoTDevice` (`118`) → `LorawanGateway` (`30`, serial `8889000`, `ClientId = 58`, `IsActive = true`): all links and gateway ownership are healthy.
  - Checked `MqttMessageAuditLog` and `MqttMessageAuditLog_Archive`: **0 rows** for device `'345'`.
  - Checked gateway `8889000` activity: it had previously sent hundreds of thousands of messages for devices `11`–`14`, with its **last message on `2026-10-16`**. Device `345` was added on **`2026-11-09`**, 24 days after the gateway stopped sending data.
- **Outcome:**
  - Created an idempotent SQL script `pennant-iot-api/sqlChanges/unregister_device_345.sql` (with safety checks on `Id`, `SerialNoOfIoTDevice`, and `ClientId`) to mark device `345` as `IsRegistered = false` so its status accurately reflects that it has never received MQTT data.

### 2. Investigated Device Count Mismatch (Dashboard `33` vs. Manage Devices `30`)
- **Finding:**
  - **Dashboard API** (`DashboardService.cs`, `GET /api/dashboard/tiles`) filters only by `IsActive == true` (plus client/area scoping for non-admin users), so it counted all **33** active traps.
  - **Manage Devices** (`manage-device.ts` → `POST masters/SteamTrap/streamtrap-details-list-paginated`) defaults to sending `IsRegistered: true`, and `SteamTrapService.GetAll` filters `x.IsRegistered == request.IsRegistered`, returning only **30** registered devices (leaving out **3** unregistered rows: `123`, `564`, `2556`).
  - Also verified that `DashboardService.cs` and `DashboardTilesResponseDto.cs` currently count only `OK`, `Cold`, `Partially Choked`, `Partially Leaking`, and `Blow Out` — there is no `Offline` count/field yet, which explains why the 11 `Offline` traps appear in the `/33` total without their own card.

### 3. Cleaned Up Unregistered ("Added Devices") Attributes
- Compared all 4 unregistered rows (`Id` `159`, `161`, `162`, `163`) against the clean reference row (`Id = 161`).
- Saved a verbatim backup CSV under `pennant-iot-api/sqlChanges/backup/steamtrap_unregistered_4_backup.csv`.
- Created an idempotent SQL script `pennant-iot-api/sqlChanges/clear_added_devices_fields.sql` to set the 20 nullable steam trap attribute columns + `InstallServiceDate` to `NULL` (and non-nullable `AmbientTemperature` to `0`) while leaving IDs, serial numbers, QR links, client/location/unit/section fields, coordinates, status flags, and audit dates untouched.

### 4. Key Architecture & Technical Learnings
- Mapped the end-to-end IoT pipeline: `SteamTrap` (physical valve) ↔ `IoTDevice` (sensor, 1:1 in practice) → `LorawanGateway` (factory gateway) → MQTT → Backend (`MqttService`) → `MqttMessageAuditLog` / `_Archive`, `IoTDevice`, and `SteamTrap.SteamTrapCondition`.
- Reviewed the encryption scheme used for client/location/unit/section names (`EncryptionService.cs`: **AES-256-CBC** with PKCS7 padding and Base64 encoding, deterministic static IV from configuration).
- Reviewed the Angular frontend setup (`pennent-crm-iot`) including `npm ci --legacy-peer-deps` for peer-dependency compatibility (`ngx-toastr@20.0.5` with Angular 22), route/service structure, and `DeviceRegistration` / `ManageDevice` / `Home` components.
- Note: Verified git remote structure (`pennant-iot` contains Flutter only; `pennant-iot-api` and `pennent-crm-iot` are separate repos) and added both nested repos to `pennant-iot/.gitignore`.

---

## 2026-12-28 — Pennant IoT Initial Investigation
- Identified the encryption algorithm used for `ClientName`, `ClientLocationName`, `ClientUnitName`, and `SectionName` in `pennant-iot-api` (`AES-256-CBC` via `System.Security.Cryptography.Aes`).
- Mapped entity relationships for device/location lookups (`SteamTrap`, `IoTDevice`, `Client`, `ClientLocation`, `ClientUnit`, `ClientUnitSection`) and device uniqueness (`SerialNoOfIoTDevice` enforced in `SteamTrapService.cs`).
- Started debugging the partial `/device-registration` view for Century Enka device `345`.

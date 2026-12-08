# Ruijie RG-SMP+ Third-Party API Usage Guide

Source: https://www.ruijie.com/en-global/support/documents/slide_rg-smp-international-version-3-6-third-party-api-usage-guide/

## Overview

Ruijie Simple Management Platform+ (RG-SMP+) is a next-generation identity-based secure and intelligent terminal access management platform. This document describes how to use the third-party APIs of RG-SMP+. Once authentication is successful, you can customize the management of RG-SMP+ through the interfaces provided.

## Service Process

1. Access the RG-SMP+ web interface at `https://<IP>`.
2. Log in and navigate to **System Settings > Other Global Parameters > Authentication Config > Third-Party Authentication Domain Config**.
3. Add an authorized application for accessing open interfaces.
4. Obtain the app ID and app password from the application editing page.
5. Call the authentication API to obtain an `access_token`.
6. Use the Bearer token in the `Authorization` header for all subsequent API calls.

> **Note:** The token is valid for 2 hours. Before it expires, request a new token by calling `/sso/oauth2.0/accessToken`.

## Third-Party APIs

| Interface Category | Interface Name | Interface URL |
|---|---|---|
| Authentication | Obtaining Access Credentials | `/sso/oauth2.0/accessToken` |
| User Management | Querying User Info List | `/smpplus/api/public/v1/list/users` |
| User Management | Querying Online User List | `/smpplus/api/public/v1/list/onlineUsers` |
| User Management | Querying Blocklisted User List | `/smpplus/api/public/v1/list/blockList` |
| User Management | Forcing User Offline | `/smpplus/api/public/v1/user/forceOfflineOnlineUser` |
| User Management | Forcibly Blocklisting Users | `/smpplus/api/public/v1/user/addBlockList` |
| Log Query | Querying Administrator Operation Log List | `/smpplus/api/public/v1/list/adminOps` |
| Log Query | Querying Log List of User Internet Access Details | `/smpplus/api/public/v1/list/onlineDetails` |
| Log Query | Querying Log List of User Authentication Failure Details | `/smpplus/api/public/v1/list/authFailLogs` |
| MAB Management | Querying MAB List | `/smpplus/api/public/v1/mabAuthen/getMabRecords` |
| MAB Management | MAB API | `/smpplus/api/public/v1/mabAuthen/addMabRecord` |
| MAB Management | Deleting MAB Registrations | `/smpplus/api/public/v1/mabAuthen/deleteMabRecord` |
| MAB Management | Modifying MAB Registrations | `/smpplus/api/public/v1/mabAuthen/updateMabRecord` |

## Calling APIs

### Establishing a Connection

- Use the RG-SMP+ server's management IP to access the API.
- In cluster mode, use the cluster IP address. In standalone mode, use the management IP address of the standalone server.
- Third-party APIs support both HTTP and HTTPS communication. HTTPS is more secure, while HTTP is more efficient.
- For service requests, the API URL starts with `/smpplus/api/public/`.
- Content-Type is `application/json`.
- Character encoding is UTF-8.

### Common Parameters

| Parameter | Location | Type | Mandatory | Description |
|---|---|---|---|---|
| Authorization | Header | String | Yes | `Bearer {access_token}` |

### Return Results

**Correct Result:**

```json
{
  "code": 200,
  "data": {
    // Success.
  }
}
```

**Error Result:**

```json
{
  "code": 412,
  "message": "Precondition Failed",
  "data": {
    "errorCode": 1020001,
    "errorMessage": "Query interface data format exception"
  }
}
```

## Authentication Interfaces

### Obtaining Access Credentials

- **URL:** `/sso/oauth2.0/accessToken`
- **Request action:** POST
- **Content-Type:** `multipart/form-data`
- **Access token validity:** 2 hours

**Input Parameters:**

| Parameter | Location | Type | Mandatory | Description |
|---|---|---|---|---|
| grant_type | Body | String | Yes | `client_credentials` |
| client_id | Body | String | Yes | App ID |
| client_secret | Body | String | Yes | App password |

**Output Parameters:**

| Parameter | Location | Type | Description |
|---|---|---|---|
| access_token | Body | String | The access token |
| token_type | Body | String | The token type, fixed value `bearer` |

## RG-SMP+ APIs

### 6.1 User Management Interfaces

#### 6.1.1 Querying User Info List

- **URL:** `/smpplus/api/public/v1/list/users`
- **Request action:** POST
- **Content-Type:** `application/json`
- **Paginated Query Mode:** Query the specific page based on `pageNum` and `pageSize`.

**Input Parameters:**

| Parameter | Location | Type | Mandatory | Description |
|---|---|---|---|---|
| userName | Body | String | No | Username. Exact match. |
| userFullName | Body | String | No | Full name. Exact match. |
| userType | Body | Enum | No | 0: Common user, 2: Third-party identity center user |
| status | Body | Enum | No | 1: Active, 0: Suspended |
| pageSize | Body | Integer | No | Default 20, range 1-100 |
| pageNum | Body | Integer | No | Default 1, range 1-2147483 |

**Output Parameters:**

Returns `code`, `message`, `data` with `pageNum`, `pageSize`, `total`, `results` array containing `userObjectId`, `userName`, `userFullName`, `userType`, `status`, `userGroupId`, `userGroupName`, `creator`, `createTime`, `expireType`, `expireTime`.

#### 6.1.2 Querying Online User List

- **URL:** `/smpplus/api/public/v1/list/onlineUsers`
- **Request action:** POST

**Input Parameters:** `userName`, `userFullName`, `terminalMac`, `terminalIPv4`, `pageSize`, `pageNum`.

**Output Parameters:** Returns `results` array with `id`, `userName`, `userFullName`, `terminalMac`, `terminalIPv4`, `nasIPv4`, `accessType`, `accessTime`, `onlineDuration`.

#### 6.1.3 Querying Blocklisted User List

- **URL:** `/smpplus/api/public/v1/list/blockList`
- **Request action:** POST

**Input Parameters:** `userName`, `userFullName`, `terminalMac`, `registerType`, `pageSize`, `pageNum`.

**Output Parameters:** Returns `results` array with `id`, `userId`, `userName`, `userFullName`, `macAddr`, `validateEnd`, `blackListTips`, `creator`, `registerType`.

#### 6.1.4 Forcing User Offline

- **URL:** `/smpplus/api/public/v1/user/forceOfflineOnlineUser`
- **Request action:** POST
- **Operation Mode:** Batch operation

**Input Parameters:** Array of user session IDs (max 10).

**Output Parameters:** Returns `total`, `successList`, `failList`.

#### 6.1.5 Forcibly Blocklisting Users

- **URL:** `/smpplus/api/public/v1/user/addBlockList`
- **Request action:** POST
- **Operation Mode:** Batch operation

**Input Parameters:**

| Parameter | Type | Mandatory | Description |
|---|---|---|---|
| userObjectIds | Array | Yes | User ID list (max 10) |
| period | Enum | Yes | year, month, day, hour, min, spec_time, permanent |
| periodCnt | Integer | No | Required if period is not spec_time/permanent |
| validateEnd | Long | No | Required if period is spec_time |
| blackListTips | String | No | Message displayed when blocked |

**Output Parameters:** Returns `total`, `successList`, `failList` with `id` and `errMsg`.

### 6.2 Log Query Interfaces

#### 6.2.1 Querying Administrator Operation Log List

- **URL:** `/smpplus/api/public/v1/list/adminOps`
- **Paginated Query Mode:** Pagination based on `lastId` and `pageSize`.

**Input Parameters:** `operateStartTime`, `operateEndTime`, `operateUserId`, `operateType`, `clientIpAddress`, `operateMenu`, `pageSize`, `lastId`.

**Output Parameters:** Returns `results` array with `_id`, `clientIpAddress`, `operateMenu`, `result`, `failReason`, `operateTime`, `operateType`, `operateUserId`, `operateUserName`, `beforeData`, `afterData`.

#### 6.2.2 Querying Log List of User Internet Access Details

- **URL:** `/smpplus/api/public/v1/list/onlineDetails`

**Input Parameters:** `userName`, `userFullName`, `terminalMac`, `terminalIPv4`, `pageSize`, `lastId`.

**Output Parameters:** Returns `results` array with `id`, `userName`, `userFullName`, `accessType`, `terminalMac`, `terminalIPv4`, `nasIPv4`, `userType`, `userGroup`, `accessTime`, `offlineTime`, `onlineDuration`, `offlineCause`.

#### 6.2.3 Querying Log List of User Authentication Failure Details

- **URL:** `/smpplus/api/public/v1/list/authFailLogs`

**Input Parameters:** `userName`, `userFullName`, `terminalMac`, `terminalIPv4`, `pageSize`, `lastId`.

**Output Parameters:** Returns `results` array with `id`, `userName`, `userFullName`, `nasIPv4`, `accessType`, `nodeAreaId`, `nodeArea`, `terminalMac`, `terminalIPv4`, `authTime`, `failCause`.

### 6.3 MAB Management Interfaces

#### 6.3.1 Querying MAB List

- **URL:** `/smpplus/api/public/v1/mabAuthen/getMabRecords`

**Input Parameters:** `registerTimeFrom`, `registerTimeTo`, `userName`, `userFullName`, `macAddr`, `pageSize`, `lastId`.

**Output Parameters:** Returns `results` array with `id`, `userName`, `userFullName`, `macAddr`, `mabRange`, `ssid`, `validateEnd`, `registeType`, `registeUser`, `registeDate`, `lastUpdateTime`, `lastUpdater`.

#### 6.3.2 MAB API

- **URL:** `/smpplus/api/public/v1/mabAuthen/addMabRecord`
- **Operation Mode:** Batch operation on max 20 items

**Input Parameters:**

| Parameter | Type | Mandatory | Description |
|---|---|---|---|
| list | Array | Yes | MAB list |
| userObjectId | String | Yes | User ID |
| macAddr | String | Yes | Terminal MAC address |
| mabRange | Enum | Yes | ALL_SSID_ALLOW or SPECIFY_SSID_ALLOW |
| mabNets | Array | No | Required when mabRange is SPECIFY_SSID_ALLOW |
| ssids | String | No | Required when mabNets is WIRELESS_NET |
| validateEnd | Long | Yes | Expiration timestamp in milliseconds |

**Output Parameters:** Returns array with `bindError`, `bindSuccess`, `remainNum`.

#### 6.3.3 Deleting MAB Registrations

- **URL:** `/smpplus/api/public/v1/mabAuthen/deleteMabRecord`
- **Operation Mode:** Batch operation on max 20 items

**Input Parameters:** Array of MAB record IDs.

#### 6.3.4 Modifying MAB Registrations

- **URL:** `/smpplus/api/public/v1/mabAuthen/updateMabRecord`

**Input Parameters:** `id`, `validateEnd`.

## 7 Common Error Codes

| Error Code | Description | Recommended Action |
|---|---|---|
| 1000000 | Internal Server Error | Try again after system is stable |
| 1000001 | Incorrect blocklist configuration file format | Correct format per documentation |
| 1010001 | Empty management interface ID | Enter the ID in request parameter |
| 1010002 | Number of batch requests exceeding upper limit | Break down into smaller batches |
| 1010003 | Incorrect input of enumeration type | Check enumerated values |
| 1010004 | Incorrect input of management interface | Adjust input parameters |
| 1020001 | Incorrect data format of query interface | Adjust input parameters |
| 1020002 | Incorrect input of enumeration type | Check enumerated values |
| 1020003 | Number of per-page query entries exceeding upper limit | Reduce page size |
| 1020004 | Incorrect MAC address format | Use empty, colon, or hyphen separator |
| 1020005 | Incorrect IP format | Use dot separator |
| 1020006 | Incorrect ID format | Correct ID format |

## 8 Masking Fields in a Query Interface

Application Scenario: Customers can mask certain fields for privacy or security.

Procedure:

1. Configure a directory for `smpplus-mda` component.
2. Create/edit `api.blacklist.yml` in YAML format.
3. Specify interface query keys and fields to mask.
4. Restart the `smpplus-mda` component.

Example `api.blacklist.yml`:

```yaml
userInfoQuery:
  - userFullName

mabQuery:
  - userFullName
```

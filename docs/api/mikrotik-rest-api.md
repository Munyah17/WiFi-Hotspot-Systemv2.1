# MikroTik RouterOS REST API

Source: https://manual.mikrotik.com/docs/introduction/ (RouterOS Management tools > REST API)

## Overview

The term "REST API" generally refers to an API accessed via HTTP protocol at a predefined set of resource-oriented URLs.

Starting from RouterOS v7.1beta4, it is implemented as a JSON wrapper interface of the console API. It allows you to create, read, update and delete resources and call arbitrary console commands.

To start using REST API, the `www-ssl` or `www` service must be configured and running. When the `www-ssl` service (HTTPS access) is enabled, the REST service can be accessed by connecting to `https://<routers_IP>/rest`. When `www` service (HTTP access) is enabled the REST service can be accessed by connecting to `http://<routers_IP>/rest`.

> **Warning:** We do not advise enabling HTTP access (`www` service). The main risk is that authentication credentials can be read with passive eavesdropping. Use it only when performing tests (not in production) and when you are certain that nobody can listen in.

## Authentication

Authentication to the REST API is performed via HTTP Basic Auth. Provide your username and password (same as for the console user, by default `admin` with no password).

You have to set up certificates to use secure HTTPS. If self-signed certs are used, the CA must be imported to the trusted root. However, for testing purposes, it is possible to connect insecurely (for cURL use `-k` flag, for wget use `--no-check-certificate`).

## JSON Format

Server broadly follows ECMA-404 standard, with the following notes:

- In JSON replies all object values are encoded as strings, even if the underlying data is a number or a boolean.
- The server also accepts numbers in octal format (begins with `0`) and hexadecimal format (begins with `0x`). If the numbers are sent in a string format, they are assumed to be in decimal format.
- Numbers with exponents are not supported.

## HTTP Methods

| HTTP Verb | CRUD | ROS | Description |
|---|---|---|---|
| GET | Read | `print` | To get the records. |
| PATCH | Update/Modify | `set` | To update a single record. |
| PUT | Create | `add` | To create a new record. |
| DELETE | Delete | `remove` | To delete a single record. |
| POST | Universal | — | Universal method to get access to all console commands. |

## GET

This method allows getting the list of all records or a single record from the specified menu encoded in the URL.

For example, get all IP addresses (equivalent to the `ip/address/print` command from the CLI):

```bash
curl -k -u admin: https://10.155.101.214/rest/ip/address
```

Response:

```json
[{".id":"*1","actual-interface":"ether2","address":"10.0.0.111/24","disabled":"false",
"dynamic":"false","interface":"ether2","invalid":"false","network":"10.0.0.0"},
{".id":"*2","actual-interface":"ether3","address":"10.0.0.109/24","disabled":"true",
"dynamic":"false","interface":"ether3","invalid":"false","network":"10.0.0.0"}]
```

To return a single record, append the ID at the end of the URL:

```bash
curl -k -u admin: https://10.155.101.214/rest/ip/address/*1
```

If table contains named parameters, then name instead of ID can be used, for example, get ether1:

```bash
curl -k -u admin: https://10.155.101.214/rest/interface/ether1
```

It is also possible to filter the output, for example, return only valid addresses that belong to the `10.155.101.0` network:

```bash
curl -k -u admin: "https://10.155.101.214/rest/ip/address?network=10.155.101.0&dynamic=true"
```

Another example returns only addresses on the `dummy` interface and with the comment `test`:

```bash
curl -k -u admin: 'https://10.155.101.214/rest/ip/address?comment=test&interface=dummy'
```

If you want to return only specific properties, you can use the `.proplist`, followed by the `=` and a list of comma-separated properties. For example, to show only the address and if it's disabled:

```bash
curl -k -u admin: https://10.155.101.214/rest/ip/address?.proplist=address,disabled
```

Response:

```json
[{"address":"10.0.0.111/24","disabled":"false"},{"address":"10.0.0.109/24","disabled":"true"}]
```

## PATCH

This method is used to update a single record. Set PATCH call body as a JSON object which contains fields and values of the properties to be updated. For example, add a comment:

```bash
curl -k -u admin: -X PATCH https://10.155.101.214/rest/ip/address/*3 \
  --data '{"comment": "test"}' -H "content-type: application/json"
```

In case of a successful update, the server returns the updated object with all its parameters.

## PUT

A method is used to create new records in the menu encoded in the URL. The body should be set as a JSON object containing parameters applied to the newly created record.

In case of success, the server returns the created object with all its parameters.

Only one resource can be created in a single request.

For example, add an IP address to a dummy interface:

```bash
curl -k -u admin: -X PUT https://10.155.101.214/rest/ip/address \
  --data '{"address": "192.168.111.111", "interface": "dummy"}' -H "content-type: application/json"
```

## DELETE

This method is used to delete the record with a specified ID from the menu encoded in the URL. If the deletion has been succeeded, the server responds with an empty response. For example, call to delete the record twice, on second call router will return 404 error:

```bash
curl -k -u admin: -X DELETE https://10.155.101.214/rest/ip/address/*9
curl -k -u admin: -X DELETE https://10.155.101.214/rest/ip/address/*9
```

Response:

```json
{"error":404,"message":"Not Found"}
```

## POST

All the API features are available through the POST method. The command word is encoded in the header and optional parameters are passed in the JSON object with the corresponding fields and values. For example, to change the password of the active user, send:

```bash
POST https://router/rest/password
{"old-password":"old","new-password":"N3w", "confirm-new-password":"N3w"}
```

REST response is structured similar to API response:

- If the response contains `!re` sentences (records), the JSON reply will contain a list of objects.
- If the `!done` sentence contains data, the JSON reply will contain an object with the data.
- If there are no records or data in the `!done` sentence, the response will hold an empty list.
- There are two special keys: `.proplist` and `.query`, which are used with the `print` command word.

### Proplist

The `.proplist` key is used to create `.proplist` attribute word. The values can be a single string with comma-separated values:

```bash
POST https://router/rest/interface/print
{".proplist":"name,type"}
```

or a list of strings:

```bash
POST https://router/rest/interface/print
{".proplist":["name","type"]}
```

For example, return address and interface properties from the `ip/address` list:

```bash
curl -k -u admin: -X POST https://10.155.101.214/rest/ip/address/print\
  --data '{"_proplist": ["address","interface"]}' -H "content-type: application/json"
```

Response:

```json
[{"address":"192.168.99.2/24","interface":"dummy"},
{"address":"172.16.5.1/24","interface":"sfpplus1"},
{"address":"172.16.6.1/24","interface":"sfp2"},
{"address":"172.16.7.1/24","interface":"sfp3"},
{"address":"10.155.101.214/24","interface":"sfp12"},
{"address":"192.168.111.111/32","interface":"dummy"}]
```

### Query

The `.query` key is used to create a query stack. The value is a list of query words. For example this POST request:

```bash
POST https://router/rest/interface/print
{".query":["type=ether","type=vlan","#|"]}
```

is equivalent to this API sentence:

```
/interface/print
?type=ether
?type=vlan
?#|!
```

For example, let's combine `query` and `proplist`, to return `.id`, `address`, and `interface` properties for all dynamic records and records with the network `192.168.111.111`:

```bash
curl -k -u admin: -X POST https://10.155.101.214/rest/ip/address/print \
  --data '{".proplist": [".id","address","interface"], ".query": ["network=192.168.111.111","dynamic=true","#|"]}'\
  -H "content-type: application/json"
```

Response:

```json
[{".id":"*8","address":"10.155.101.214/24","interface":"sfp12"},
{".id":"*A","address":"192.168.111.111/32","interface":"dummy"}]
```

## Timeout

If the command runs indefinitely, it will timeout and the connection will be closed with an error. The current timeout interval is 60 seconds. To avoid timeout errors, add a parameter that would sufficiently limit the command execution time.

Timeout is not affected by the parameters passed to the commands. If the command is set to run for an hour, it will terminate early and return an error message.

For example, let's see what we get when the ping command exceeds the timeout and how to prevent this by adding a count parameter:

```bash
curl -k -u admin: -X POST https://10.155.101.214/rest/ping \
  --data '{"address":"10.155.101.1"}' \
  -H "content-type: application/json"
```

Response:

```json
{"detail":"Session closed","error":400,"message":"Bad Request"}
```

```bash
curl -k -u admin: -X POST https://10.155.101.214/rest/ping \
  --data '{"address":"10.155.101.1","count":"4"}' \
  -H "content-type: application/json"
```

Response:

```json
[{"avg-rtt":"453us","host":"10.155.101.1","max-rtt":"453us","min-rtt":"453us","packet-loss":"0","received":"1","sent":"1","seq":"0","size":"56","time":"453us","ttl":"64"},
{"avg-rtt":"417us","host":"10.155.101.1","max-rtt":"453us","min-rtt":"382us","packet-loss":"0","received":"2","sent":"2","seq":"1","size":"56","time":"382us","ttl":"64"},
{"avg-rtt":"495us","host":"10.155.101.1","max-rtt":"650us","min-rtt":"382us","packet-loss":"0","received":"3","sent":"3","seq":"2","size":"56","time":"650us","ttl":"64"},
{"avg-rtt":"461us","host":"10.155.101.1","max-rtt":"650us","min-rtt":"359us","packet-loss":"0","received":"4","sent":"4","seq":"3","size":"56","time":"359us","ttl":"64"}]
```

Another example is a bandwidth test tool, which can be limited by providing run duration:

```bash
curl -k -u admin: -X POST 'https://10.155.101.214/rest/tool/bandwidth-test' \
  --data '{"address":"10.155.101.1","duration":"2s"}' \
  -H "content-type: application/json"
```

## Errors

The success or failure of the API calls is indicated in the HTTP status code. In case of failure (status code 400 or larger), the body of the response contains a JSON object with the error code, a description of the error, and optional error details. For example, trying to delete an interface will return:

```json
{"error":406,"message":"Not Acceptable","detail":"no such command or directory (remove)"}
```

## Examples

Below we have added a short collection of REST API calls you can make to your devices:

**Make a log entry:**

```bash
curl -k -u <username>:<password> -X POST http://<ip-address>/rest/execute --data '{"script":"/log/info test"}' -H "content-type: application/json"
```

**Run a script:**

```bash
curl -k -u <username>:<password> https://<ip-address>/rest/system/script/run --data '{".id":"*1"}' -H "content-type: application/json"
```

**LTE monitor once:**

```bash
curl -k -u <username>:<password> https://<ip-address>/rest/interface/lte/monitor -d '{"numbers":"0", "once":""}' -H "content-type: application/json"
```

**WiFi monitor once:**

```bash
curl -k -u <username>:<password> -X POST "http://<ip-address>/rest/interface/wifi/monitor" -H "Content-Type: application/json" -d '{ "numbers": "wifi1", "once":"" }'
```

**Export device configuration:**

```bash
curl -k -u <username>:<password> https://<ip-address>/rest/export --data '{"compact":"","file":"test.rsc"}' -H "content-type: application/json"
```

**Move a firewall entry (switch positions):**

```bash
curl -k -u <username>:<password> -X POST http://<ip-address>/rest/ip/firewall/nat/move --data '{".id":"*9",".id":"*C"}' -H "content-type: application/json"
```

**LTE firmware update:**

```bash
curl -k -u <username>:<password> -X POST 'http://<ip-address>/rest/interface/lte/firmware-upgrade' --data '{"number":"lte2"}' -H "content-type: application/json"
```

**Get OIDs from /system resource:**

```bash
curl -k -u <username>:<password> -X POST http://<ip-address>/rest/system/resource/print --data '{"oid":""}' -H "content-type: application/json"
```

There is no option to run a "continuous" command, like "monitor" via REST API. Use "monitor once" parameter instead to print the result once.

An example of using `/tool fetch` to run a REST API POST to another RouterOS device:

```
/tool fetch http-method=post url="http://<ip-address>/rest/execute" http-data="{\"script\":\"/log info fetchtest\"}" http-header-field="Content-Type:application/json" output=user user=<username> password=<password>
```

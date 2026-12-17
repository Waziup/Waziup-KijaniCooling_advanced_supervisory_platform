# BEFORE PUSHING CODE!
- Delete data in wazigate_token.txt file
- Copy contents from the file TEMPLATE-asb_wazigate_config.json to asb_wazigate_config.json


# On Windows

## Install WaziGate Edge and its dependencies

On your local PC, download and install [Node.js](https://nodejs.org/en/download/), [Go programming language](https://go.dev/) and [MongoDB](https://www.mongodb.com/try/download/community) (supported upto version 5.0.14 and below).

Then, get WaziGate Edge source files: XXXXXXXXXXXXXXXXXXXXXXXXXXX recursive
```
git clone --recursive https://github.com/Waziup/wazigate-edge.git
cd wazigate-edge
```

Compile the source and build the wazigate-edge executable:
```
go build .
```

Next start MongoDB on the host computer. On Windows, MongoDB files are by default installed in the directory `C:\Program Files\MongoDB\Server\5.0\bin`. Here `5.0` is the version you have installed. From this directory we need to run the `mongod` application.

Next, start the wazigate-edge server:
```
.\wazigate-edge.exe -www wazigate-dashboard
```

## Start WaziGate dashboard

Still on your local PC in another terminal/CMD, navigate into the wazigate-dashboard directory:
```
cd wazigate-dashboard
```

Paste the following in the .env file (wazigate-dashbord/.env):
```
VITE_WAZIGATE_API_URL=http://localhost
```

Next install the dependencies:
```
npm install --force
```

Finally run the development with the command:
```
npm run dev
```

To view data on the WaziGate dashboard, you need to open the interface in your browser, without CORS protections. With Chrome, you can run it like that:
```
google-chrome --disable-site-isolation-trials --disable-web-security --user-data-dir="~/tmp"
```
## Run the KijaniCooling supervisory platform

The following commands are run from the [Waziup-KijaniCooling_advanced_supervisory_platform repository](https://github.com/Waziup/Waziup-KijaniCooling_advanced_supervisory_platform).

First, clone the rep on your local PC and navigate into it:
```
cd Waziup-KijaniCooling_advanced_supervisory_platform
```

1. Create a virtual environment by running the command:
``` 
python -m venv env 
```

2. Activate the virtual environment:
```
.\env\Scripts\activate
```

You can upgrade pip with the command:
```
python -m pip install --upgrade pip
```

3. Install dependencies:
```
pip install -r requirements.txt
```

>**Note:** FOR DEVELOPMENT MODE! If you intend to use a local WaziGate-Edge server, ensure `WAZIGATE_URL` is set to localhost. If however you want to push data to a WaziGate, set `WAZIGATE_URL` to the gateway's IP address. `WAZIGATE_URL` is defined in `data-ingestion/wazigate/wazigate_EdgeAPI_util.py`.

4. Run the main Python file:
```
python main.py
```


## Run the KijaniCooling supervisory platform with Docker

Follow these steps from the repository root to run KijaniCooling with Docker Compose.

1. Build and start the containers:
```powershell
docker-compose up --build -d
```

2. Open the frontend UI in your browser:
```text
http://localhost:5174
```

3. If you want to stop the stack:
```powershell
docker-compose down
```

4. If you need to rebuild only say the frontend and run it:
```powershell
docker-compose build frontend
docker-compose up -d frontend
```

>**Note:** The backend container is not exposed on a host port by default. The frontend is served on `5174`, and the backend communicates with the local WaziGate gateway via `host.docker.internal`.

>**Note:** If your WaziGate server is running on the local host, the frontend is configured to use `http://localhost` for WaziGate API requests.

# License
GPL-3.0 license??

# Directory structure
<!--
root/
│
├── ai-engine/
│   ├── inference/
│   ├── model/
│   └── training/
│
├── api/ 
│
├── data-ingestion/
│   ├── modbus-client/
│   ├── virtual-plant/
│   ├── wazigate/
│   └── weather-client/
│
├── multimodal-interface/
│   ├── scada_fluxa/
│   └── web-dashboard/
│
├── optimization/
│   ├── energy/
│   └── logistics/
│
└── docs??/
-->


# Notes

## Configuration

Most settings are Python variables at the top of the file they belong to. Restart `main.py` (or the backend container) after changing them, except the aggregation method, which can also be switched at runtime with the [API](#api).

### System start-up: `main.py`

| Variable | Default | Description |
|---|---|---|
| `START_VIRTUAL_PLANT` | `True` | Start the simulated plant (a Modbus server with random values). Set to `False` when reading a real plant. |
| `START_PLANT_SUPERVISORY_CLIENT` | `True` | Start the client that reads the plant over Modbus, posts the values to WaziGate and computes the performance metrics. |
| `START_API_SERVER` | `True` | Start the API server used by the web application. |
| `AGGREGATION_METHOD` | `aggregation.MEAN` | How the dashboard weekly metrics and graphs aggregate the readings: `aggregation.MEAN`, `aggregation.MEDIAN` or `aggregation.MODE`. See [Dashboard metrics](#dashboard-metrics). An invalid value stops the system at start-up. |

### Dashboard metrics: `backend/util_api/aggregation.py`

| Variable | Default | Description |
|---|---|---|
| `DECIMAL_PLACES` | `2` | Decimal places of the aggregated values shown on the dashboard cards and graphs. |
| `GRAPH_POINTS_PER_DAY` | `1` | Points per day in the *Energy Output Trend* and *Actual vs Target Gas Production* graphs. `1`: one value per day. `2`: two values per day, 12AM (00:00 - 11:59) and 12PM (12:00 - 23:59). Any other value stops the system at start-up. |
| `MODE_SIGNIFICANT_DIGITS` | `3` | With `MODE`, readings are rounded to this number of significant digits before counting the most frequent value (e.g. 523.7 -> 524, 0.1234 -> 0.123). |

Other dashboard settings:
- `backend/util_api/dashboard_api.py`: `DASHBOARD_SENSORS` (the sensors whose latest values are shown on the dashboard, per WaziGate device), `WEEKLY_METRICS` and `WEEK_DAYS` (7).
- `backend/util_api/history_cache.py`: `refresh_interval` of `SensorHistory` (300 s), how often new readings are read from WaziGate for the weekly metrics and graphs.

### WaziGate connection: `backend/data_ingestion/wazigate/wazigate_EdgeAPI_util.py`

| Variable | Default | Description |
|---|---|---|
| `WAZIGATE_URL` | `http://localhost` | WaziGate address. Read from the `WAZIGATE_URL` environment variable, `docker-compose.yml` sets it to `http://host.docker.internal:80` (the WaziGate on the Docker host). |
| `USERNAME`, `PASSWORD` | WaziGate defaults | WaziGate login used to get the API token. |
| `REQUEST_TIMEOUT` | `10` | Timeout of WaziGate requests, in seconds. |
| `HISTORY_REQUEST_TIMEOUT` | `60` | Timeout of value history requests (they can be large), in seconds. |

The WaziGate token is cached in `backend/data_ingestion/config/wazigate_token.txt` and renewed automatically when it expires. MQTT settings (`MQTT_BROKER`, `MQTT_PORT`) are in `wazigate_EdgeMQTT_util.py`; MQTT publishing is currently disabled, values are posted with the REST API.

### Plant data

| File | Variable | Default | Description |
|---|---|---|---|
| `backend/data_ingestion/edge_supervisory_client/run_client.py` | `CLIENT_POLL_INTERVAL` | `300` | How often the plant is read, its values posted to WaziGate and the metrics computed, in seconds. |
| `backend/data_ingestion/edge_supervisory_client/run_client.py` | `ModbusClient(host, port)` | `127.0.0.1`, `12345` | Modbus address of the plant. Change it to read a real PLC. |
| `backend/data_ingestion/virtual_plant/biodigester_server/run_plant.py` | `PLANT_UPDATE_INTERVAL` | `1200` | How often the virtual plant generates new values, in seconds. |
| `backend/data_ingestion/virtual_plant/biodigester_server/plant_variables.py` | `*_min`, `*_max` | | Value ranges of the virtual plant sensors. |

The performance metrics (energy output, gas production, substrate feeding rate) are computed in `backend/optimization/` (`energy/energy_processor.py`, `logistics/gas_production_processor.py`, `logistics/substrate_feeding_rate_processor.py`) and posted to the `KijaniCooling ASB metrics` WaziGate device. Their formulas are placeholders for now.

### Config file: `backend/data_ingestion/config/asb_wazigate_config.json`

- `gas_production_target`: target gas production (m³/h), the target line of the *Actual vs Target Gas Production* graph.
- `devices`: WaziGate devices and their sensors. The supervisory client finds each device and sensor on WaziGate by name, creates the missing ones and stores their IDs (`device_id`, `wazigate_id`) in this file. See [BEFORE PUSHING CODE!](#before-pushing-code) to reset it.

### API server: `backend/util_api/api_server.py`

`API_HOST` (`0.0.0.0`) and `API_PORT` (`5000`).

### Web application: `frontend/web_application`

| Setting | Default | Description |
|---|---|---|
| `VITE_BACKEND_API_URL` (env, build time) | empty | Backend URL. Empty means same origin: nginx (Docker) and the Vite dev server proxy `/kijanicooling/api/` to the backend on port 5000. |
| `VITE_LOGISTICS_REPORTS_URL` (env, build time) | empty | Endpoint of the Logistics reports data, used when `SAMPLE_DATA_MODE` is `false`. |
| `SAMPLE_DATA_MODE` in `src/components/logistics/logisticsSampleData.js` | `true` | Show sample data on the Logistics reports. |
| `ISSUE_STATUS_SAMPLE_DATA_MODE` in `src/components/troubleshooting/issueStatusSampleData.js` | `true` | Show sample issue statuses on the Troubleshooting page. |
| `STALE_AFTER_MS` in `pages/dashboard.jsx` | `10000` | After this time without new data the dashboard shows the "No new data from the gateway" banner. Keep it in step with troubleshooting guide G1. |
| `GRAPHS_REFRESH_INTERVAL` in `pages/dashboard.jsx` | 5 min | How often the dashboard graphs are reloaded. The live values are polled every 2 s. |

Debug logging: most backend modules have a `show_debug_print` flag at the top.

## API

The backend serves a REST API under `/kijanicooling/api/v1`, with JSON responses and no authentication:
- through the web application (nginx proxy): `http://<host>:5174/kijanicooling/api/v1/...`
- directly from the backend: `http://<host>:5000/kijanicooling/api/v1/...`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/config` | Content of `asb_wazigate_config.json`. |
| GET | `/dashboard` | Latest dashboard sensor values and the weekly performance metrics. |
| GET | `/dashboard-energy-output-history` | Energy output graph points (kWh) over the last 7 days. |
| GET | `/dashboard-biogas-production` | Gas production graph points (m³/h) over the last 7 days, with the target. |
| GET, POST | `/dashboard-aggregate-mean`<br>`/dashboard-aggregate-median`<br>`/dashboard-aggregate-mode` | Switch the aggregation method of the weekly metrics and graphs. |

### GET `/dashboard`

Polled every 2 s by the dashboard. Sensor values are the latest values on WaziGate, keyed by the uppercase signal name (`null` when there is no value). The weekly metrics are `null` until the history is loaded from WaziGate after start-up.

```json
{
  "PI_06_3": 42.0, "TI_06_1": 37.5, "VG1": 250.1, "SI_02": 1, "AL_02": 0, "...": "...",
  "GAS_PRODUCTION_TARGET": 110,
  "AGGREGATION_METHOD": "MEAN",
  "WEEKLY_VALUES": { "ENERGY_OUTPUT": 110.05, "GAS_PRODUCTION": 25.03, "SUBSTRATE_FEEDING_RATE": 0.4 },
  "WEEKLY_CHANGE": { "ENERGY_OUTPUT": 9.7, "GAS_PRODUCTION": 25.0, "SUBSTRATE_FEEDING_RATE": -20.0 },
  "WEEKLY_TRENDS": [ { "date": "2026-12-09", "day": "Wed", "ENERGY_OUTPUT": 110.17, "GAS_PRODUCTION": 24.9, "SUBSTRATE_FEEDING_RATE": 0.4 }, "..." ]
}
```

- `WEEKLY_VALUES`: aggregate of the last 7 days (168 hours), shown on the *Weekly Performance Metrics* cards.
- `WEEKLY_CHANGE`: % change of `WEEKLY_VALUES` compared to the 7 days before.
- `WEEKLY_TRENDS`: aggregate of each of the last 7 days (UTC days).

### GET `/dashboard-energy-output-history` and `/dashboard-biogas-production`

Optional query parameter `utc_offset`: the viewer's offset from UTC in minutes (e.g. `180` for East Africa Time, as sent by the browser), so the points follow the viewer's local days. Default `0` (UTC days).

```
GET /kijanicooling/api/v1/dashboard-biogas-production?utc_offset=180
```
```json
{
  "method": "MEAN",
  "points_per_day": 1,
  "target": 110,
  "values": [
    { "time": "2026-12-08T21:00:00Z", "value": 24.87 },
    { "time": "2026-12-09T21:00:00Z", "value": 25.12 },
    "..."
  ]
}
```

`time` is the start of the period in UTC (here local midnight), `value` is `null` for periods without readings (e.g. the rest of today). `/dashboard-energy-output-history` has the same format without `target`.

### GET or POST `/dashboard-aggregate-<method>`

`<method>` is `mean`, `median` or `mode` (case-insensitive). The dashboard uses the new method immediately: the cards within 2 s, the graphs at their next refresh or page reload.

```
GET /kijanicooling/api/v1/dashboard-aggregate-median   ->  200 {"method": "MEDIAN"}
GET /kijanicooling/api/v1/dashboard-aggregate-avg      ->  400 {"error": "Unknown aggregation method 'avg', use one of MEAN, MEDIAN, MODE", "method": "MEDIAN"}
```

The method is kept in memory: after a restart, `AGGREGATION_METHOD` in `main.py` is used again. There is no authentication, so anyone who can reach the API can change it.

## Dashboard metrics

The *Weekly Performance Metrics* cards (Energy Output, Gas Production, Substrate Feeding Rate) and the *Weekly Performance Trends* graphs are computed from the value history of the `KijaniCooling ASB metrics` device on WaziGate, not from the latest values:
- **Cards**: one aggregate of all the readings of the last 7 days, with the % change compared to the 7 days before.
- **Graphs**: one aggregate per day, or per half day (`GRAPH_POINTS_PER_DAY`), over the last 7 days, in the viewer's local days.

The aggregation method applies to both:
- `MEAN`: average of the readings. The usual choice for energy and rates (mean rate x hours = total).
- `MEDIAN`: middle reading. Not pulled by short spikes or dropouts (sensor glitches, gateway outages).
- `MODE`: most frequent reading, after rounding to `MODE_SIGNIFICANT_DIGITS`. When several values are equally frequent (e.g. all readings differ), it is the mean of those values. Best for steady or discrete values.

The backend keeps the readings of the last 14 days in memory (`backend/util_api/history_cache.py`). It reads the full period from WaziGate when the API server starts, then only the new readings every 5 minutes. Because the raw readings are kept, changing the method takes effect without reloading the history. Until the first load is finished, the cards show `--`.

## Ports

| Port | Service |
|---|---|
| 5174 | Web application (nginx in Docker, which also proxies `/kijanicooling/api/` to the backend) |
| 5000 | Backend API (`docker-compose.yml` maps it to the host) |
| 80 | WaziGate API |
| 12345 | Virtual plant Modbus server (local, inside the backend) |

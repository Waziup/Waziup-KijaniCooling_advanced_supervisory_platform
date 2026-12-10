"""
KijaniBox Full Coupled Plant Simulator v2.1
============================================
Based on actual system architecture from System.png

Covers the complete signal flow:
  Mixing Tank → Holding Tank → Feed Hopper → Biodigester Tank
  → Gas line (H2S Adsorber → Dehumidifier → Biogas Measurements)
  → Blower → Safety Hydraulic Seal → Gas Holder
  → Absorption Chiller → Cold Storage Cell
  → Biogas Torch (excess/safety flare)
  + Substrate Heating System (hot water loop, key coupling)
  + Digestate Output

New components vs v1.0:
  - Mixing Tank (shredder/grinder, load cells, slurry pump M-02)
  - Holding Tank (stirrer M-03, level sensor LI-03, feeding pump M-04)
  - Feed Hopper (level sensor, screw pump with inverter)
  - H2S Adsorber (valve state)
  - Dehumidifier (inline, affects biogas quality)
  - Biogas Blower (pressure-driven, before gas holder)
  - Gas Holder (level + pressure, buffers supply to chiller)
  - Biogas Torch / Flare (safety relief when holder overfills)
  - Digestate Screw Pump (timed removal)

v2.1 fixes (so the simulation stays realistic over long runs, e.g. 180 days):
  - in_window(): windows now START at the scheduled time (were centred on it)
  - Mass balance: slurry in = feed out of the Holding Tank; digestate pump
    removes the fed volume when level is above set point (level no longer
    climbs to LAH and blocks feeding)
  - Mixing Tank refills with waste after each batch (load cells no longer stay at 0)
  - Digester starts at steady-state VS, plus a discarded warm-up period
    (no 16 m3/h start-up spike)
  - Sensor noise added only to measured outputs, not to the simulated state
    (removes random-walk drift of temperatures and level)
  - Chiller draws biogas from the Gas Holder according to cold-room demand
    (the holder now buffers supply, as intended)
  - Ambient peaks ~15:00 / lowest ~03:00, plus multi-day warm/cool spells
  - Waste VS content varies day to day (gives the forecaster something to learn)
  - Command line: --days, --seed, --warmup-days, --plot-days
"""

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.dates as mdates
from pathlib import Path
import argparse

# ─── Seed ─────────────────────────────────────────────────────────────────────
_ap = argparse.ArgumentParser(description="KijaniBox coupled plant simulator (synthetic data)")
_ap.add_argument("--days", type=int, default=5, help="days of data to output")
_ap.add_argument("--seed", type=int, default=42)
_ap.add_argument("--warmup-days", type=int, default=3, help="simulated first, then discarded")
_ap.add_argument("--plot-days", type=int, default=7, help="days shown in the plot")
args = _ap.parse_args()
np.random.seed(args.seed)

# ─── Time ─────────────────────────────────────────────────────────────────────
DURATION_DAYS = args.days
WARMUP_DAYS   = args.warmup_days
DT_MIN        = 15
dt_h          = DT_MIN / 60.0
steps_per_day = int(24 * 60 / DT_MIN)
n_out         = DURATION_DAYS * steps_per_day
n_warm        = WARMUP_DAYS * steps_per_day
n_steps       = n_warm + n_out
timestamps    = pd.date_range(pd.Timestamp("2025-03-01 00:00") - pd.Timedelta(days=WARMUP_DAYS),
                              periods=n_steps, freq=f"{DT_MIN}min")
hod           = np.array([(t.hour + t.minute/60) for t in timestamps])  # hour of day
day_idx       = np.arange(n_steps) // steps_per_day

# ─── Ambient temperature (Copernicus ERA5-Land proxy) ─────────────────────────
# v2.1: peak ~15:00, lowest ~03:00, plus slow multi-day warm/cool spells
n_days_total = day_idx[-1] + 1
_weather = np.zeros(n_days_total + 1)
for _d in range(1, n_days_total + 1):
    _weather[_d] = 0.8*_weather[_d-1] + np.random.normal(0, 1.2)
weather_offset = np.interp(np.arange(n_steps)/steps_per_day, np.arange(n_days_total + 1), _weather)
T_AMB = (22.0 + weather_offset + 6.0*np.sin(2*np.pi*(hod-9)/24)
         + np.random.normal(0, 0.3, n_steps))

# ══════════════════════════════════════════════════════════════════════════════
# PARAMETERS
# ══════════════════════════════════════════════════════════════════════════════

# --- Mixing Tank (TK-02) ---
GRINDER_SCHEDULE_H  = [6.5, 14.0]   # grinder runs before each feeding batch
GRINDER_DURATION_M  = 20            # minutes
LOAD_CELL_MAX       = 500           # kg per cell (4 cells = 2000 kg total)
MIXING_FILL_NOMINAL = 300           # kg nominal batch weight in mixing tank
MIXING_REFILL_KG_H  = 40.0          # v2.1: waste added to mixing tank between batches

# --- Slurry Pump (M-02): Mixing Tank → Holding Tank ---
SLURRY_PUMP_SCHEDULE_H = [7.0, 14.5]
SLURRY_PUMP_DUR_M      = 20
SLURRY_FLOW_RATE       = 0.5        # m3/h (v2.1: = feed pump volume, holding tank balanced)

# --- Holding Tank (TK-03) ---
HOLDING_VOL         = 3.0           # m3
HOLDING_INIT        = 0.5           # m3 initial fill
STIRRER_ON_H        = [7.2, 14.7]   # stirrer runs just before feeding pump
STIRRER_DUR_M       = 15

# --- Feed Pump (M-04): Holding Tank → Feed Hopper ---
FEED_PUMP_TIMES_H   = [7.5, 15.0]
FEED_PUMP_DUR_M     = 30
FEED_PUMP_FLOW      = 0.5           # m3/h (FIT-04)
FEED_VS_FRAC        = 0.06          # 6% volatile solids
FEED_VS_DAILY_SD    = 0.10          # v2.1: day-to-day variation of waste VS content

# --- Screw Pump: Feed Hopper → Biodigester ---
# Runs same time as feed pump, slight delay
SCREW_PUMP_DELAY_M  = 5
SCREW_INVERTER_HZ   = 25.0          # Hz, nominal

# --- Biodigester (TK-06) ---
DIGESTER_VOL        = 10.0          # m3
SUBSTRATE_INIT      = 0.70          # fill fraction
LEVEL_MAX           = 280.0         # mbar (hydraulic head proxy)
LEVEL_HIGH          = 250.0
LEVEL_LOW           = 80.0
LEVEL_INIT          = SUBSTRATE_INIT * LEVEL_MAX
LEVEL_SET           = SUBSTRATE_INIT * LEVEL_MAX   # v2.1: digestate pump keeps level here

# Biogas kinetics
YIELD_COEFF         = 0.35          # m3 biogas per kg VS
HYDROLYSIS_K        = 0.15          # per hour
T_REF               = 35.0
THETA               = 1.035

# Substrate heating (from chiller hot water coil)
UA_COIL             = 0.030         # kW/C (heating coil inside digester)
UA_DIGESTER         = 0.04          # kW/C (insulated wall loss)
BACKUP_HEATER_KW    = 1.5
BACKUP_ON_TEMP      = 34.5

# --- Gas Line ---
H2S_VALVE_OPEN      = 1             # normally open during operation
DEHUMIDIFIER_LOSS   = 0.02          # 2% volume loss from condensate removal

# --- Biogas Blower ---
BLOWER_P_THRESHOLD  = 10.0          # mbar, blower activates above this
BLOWER_FLOW_COEFF   = 0.95          # fraction of available gas pushed to holder (v2.1: was 0.8)

# --- Gas Holder ---
GAS_HOLDER_VOL      = 5.0           # m3 capacity
GAS_HOLDER_INIT     = 2.5           # m3 initial fill
HOLDER_P_NOMINAL    = 15.0          # mbar operating pressure

# --- Biogas Torch (safety flare) ---
TORCH_TRIGGER_FRAC  = 0.90          # flare activates when holder >90% full

# --- Absorption Chiller ---
BIOGAS_LHV_KW       = 21.5*1000/3600
COP_NOMINAL         = 0.65
TH4_DESIGN          = 45.0
COP_DEGRADATION     = 0.015
TH1_NOMINAL         = 55.0
FLOW_H_NOMINAL      = 0.8
VG_MIN              = 0.3
VG_MAX              = 0.8           # v2.1: max biogas draw to chiller at full demand [m3/h]
TC1_NOMINAL         = 7.0
TC4_NOMINAL         = 12.0
FLOW_C_NOMINAL      = 2.0

# --- Cold Storage Cell ---
T_CELL_SETPOINT     = 4.0
T_CELL_INIT         = 6.0
CELL_MASS           = 500.0
CP_CELL             = 3.2
UA_CELL             = 0.08

# --- Digestate Pump (M-07) ---
DIGESTATE_TIMES_H   = [10.0, 18.0]
DIGESTATE_DUR_M     = 20
DIGESTATE_FLOW      = 1.0           # m3/h (v2.1: removes the fed volume, level-controlled)

# --- Noise ---
NOISE_T    = 0.08
NOISE_F    = 0.02
NOISE_P    = 0.5
NOISE_L    = 0.3

# ══════════════════════════════════════════════════════════════════════════════
# STATE ARRAYS
# ══════════════════════════════════════════════════════════════════════════════

# Mixing Tank
grinder_on      = np.zeros(n_steps, int)
load_cells_kg   = np.zeros(n_steps)
slurry_pump_on  = np.zeros(n_steps, int)
slurry_flow     = np.zeros(n_steps)

# Holding Tank
holding_vol_m3  = np.zeros(n_steps)
stirrer_M03_on  = np.zeros(n_steps, int)
feed_pump_on    = np.zeros(n_steps, int)    # M-04 on/off
FIT_04          = np.zeros(n_steps)
holding_LI      = np.zeros(n_steps)         # level sensor LI-03
holding_FSDL    = np.zeros(n_steps, int)
holding_FSDH    = np.zeros(n_steps, int)

# Screw pump (Feed Hopper → Biodigester)
screw_pump_on   = np.zeros(n_steps, int)
screw_inv_hz    = np.zeros(n_steps)

# Biodigester
T_sub1          = np.zeros(n_steps)
T_sub2          = np.zeros(n_steps)
T_biogas_d      = np.zeros(n_steps)
substrate_lvl   = np.zeros(n_steps)
FIT_13_raw      = np.zeros(n_steps)         # raw production
PI_06_3         = np.zeros(n_steps)
stirrer_dig_on  = np.zeros(n_steps, int)
LAHH_06         = np.zeros(n_steps, int)
LAH_06          = np.zeros(n_steps, int)
LAL_06          = np.zeros(n_steps, int)
backup_heat_on  = np.zeros(n_steps, int)
Q_coil          = np.zeros(n_steps)
TI_15           = np.zeros(n_steps)
TI_16           = np.zeros(n_steps)

# Gas line
h2s_valve       = np.ones(n_steps, int)     # normally open
biogas_after_h2s= np.zeros(n_steps)
biogas_after_dh = np.zeros(n_steps)         # after dehumidifier
TI_14           = np.zeros(n_steps)         # biogas temp at measurement
FIT_13          = np.zeros(n_steps)         # measured output flow
PI_11           = np.zeros(n_steps)
PI_14           = np.zeros(n_steps)

# Blower
blower_on       = np.zeros(n_steps, int)
blower_flow     = np.zeros(n_steps)

# Gas Holder
gas_holder_m3   = np.zeros(n_steps)
gas_holder_LI   = np.zeros(n_steps)
gas_holder_P    = np.zeros(n_steps)

# Biogas Torch
torch_on        = np.zeros(n_steps, int)
torch_flow      = np.zeros(n_steps)

# Chiller
VG1             = np.zeros(n_steps)
VH1             = np.zeros(n_steps)
VC1             = np.zeros(n_steps)
VC2             = np.zeros(n_steps)
TH1             = np.zeros(n_steps)
Th4             = np.zeros(n_steps)
TC1             = np.zeros(n_steps)
TC4             = np.zeros(n_steps)
TC6             = np.zeros(n_steps)
TC7             = np.zeros(n_steps)
Pc1             = np.zeros(n_steps)
Pg1             = np.zeros(n_steps)
CH1             = np.zeros(n_steps, int)
CC1             = np.zeros(n_steps, int)
CC2             = np.zeros(n_steps, int)
COP_act         = np.zeros(n_steps)
Q_heat_kw       = np.zeros(n_steps)
Q_cool_kw       = np.zeros(n_steps)
Q_hw_kw         = np.zeros(n_steps)

# Cold Cell
T_cell          = np.zeros(n_steps)

# Digestate pump
digest_pump_on  = np.zeros(n_steps, int)

# ─── Initial conditions ───────────────────────────────────────────────────────
holding_vol_m3[0] = HOLDING_INIT
gas_holder_m3[0]  = GAS_HOLDER_INIT
substrate_lvl[0]  = LEVEL_INIT
T_sub1[0]         = 36.0
T_sub2[0]         = 35.7
T_cell[0]         = T_CELL_INIT
TH1[0]            = TH1_NOMINAL
Th4[0]            = TH4_DESIGN
load_cells_kg[0]  = MIXING_FILL_NOMINAL
# v2.1: start at steady state (daily VS fed / hydrolysis rate) instead of a full tank of VS
_vs_per_h         = (FEED_PUMP_FLOW * FEED_PUMP_DUR_M/60 * len(FEED_PUMP_TIMES_H)
                     * 1000 * FEED_VS_FRAC) / 24
vs_active         = _vs_per_h / HYDROLYSIS_K
vs_frac_today     = FEED_VS_FRAC

def in_window(h, sched, dur_min):
    """Return True if hour h is within any window starting at s and lasting dur_min."""
    return any(s <= h < s + dur_min/60 for s in sched)

# ══════════════════════════════════════════════════════════════════════════════
# SIMULATION LOOP
# ══════════════════════════════════════════════════════════════════════════════
for i in range(1, n_steps):
    h     = hod[i]
    T_amb = T_AMB[i]
    if day_idx[i] != day_idx[i-1]:   # v2.1: waste composition varies day to day
        vs_frac_today = FEED_VS_FRAC * max(0.5, np.random.normal(1.0, FEED_VS_DAILY_SD))

    # ── STEP 1: MIXING TANK ───────────────────────────────────────────────────
    grinder_on[i]  = 1 if in_window(h, GRINDER_SCHEDULE_H, GRINDER_DURATION_M) else 0
    # Load cells decrease as slurry is pumped out
    slurry_pump_on[i] = 1 if in_window(h, SLURRY_PUMP_SCHEDULE_H, SLURRY_PUMP_DUR_M) else 0
    if slurry_pump_on[i]:
        slurry_flow[i]   = SLURRY_FLOW_RATE + np.random.normal(0, NOISE_F)
        load_cells_kg[i] = max(0, load_cells_kg[i-1] - SLURRY_FLOW_RATE*dt_h*1000*0.8)
    else:
        slurry_flow[i]   = 0.0
        # Refill mixing tank gradually (manual waste addition)
        load_cells_kg[i] = min(MIXING_FILL_NOMINAL,
                               load_cells_kg[i-1] + MIXING_REFILL_KG_H*dt_h + np.random.normal(0, 1))
    load_cells_kg[i] += np.random.normal(0, 0.5)

    # ── STEP 2: HOLDING TANK ──────────────────────────────────────────────────
    # Stirrer runs before feeding
    stirrer_M03_on[i] = 1 if in_window(h, STIRRER_ON_H, STIRRER_DUR_M) else 0

    # Slurry pump fills holding tank
    hold_in  = slurry_flow[i] * dt_h
    # Feed pump (M-04) empties holding tank into feed hopper
    feed_pump_on[i] = 1 if (in_window(h, FEED_PUMP_TIMES_H, FEED_PUMP_DUR_M)
                             and holding_vol_m3[i-1] > 0.05) else 0
    if feed_pump_on[i]:
        FIT_04[i] = FEED_PUMP_FLOW + np.random.normal(0, NOISE_F)
    hold_out = FIT_04[i] * dt_h
    holding_vol_m3[i] = np.clip(holding_vol_m3[i-1] + hold_in - hold_out,
                                  0, HOLDING_VOL)
    # Level sensor LI-03 (fraction of holding tank volume)
    holding_LI[i]   = holding_vol_m3[i] / HOLDING_VOL * 100 + np.random.normal(0, 0.5)
    holding_FSDL[i] = 1 if holding_vol_m3[i] < 0.1 else 0
    holding_FSDH[i] = 1 if holding_vol_m3[i] > HOLDING_VOL*0.9 else 0

    # ── STEP 3: SCREW PUMP (Feed Hopper → Biodigester) ───────────────────────
    # Runs with a slight delay after feed pump
    screw_pump_on[i] = 1 if in_window(h, [t + SCREW_PUMP_DELAY_M/60
                                           for t in FEED_PUMP_TIMES_H],
                                       FEED_PUMP_DUR_M) else 0
    screw_inv_hz[i]  = SCREW_INVERTER_HZ if screw_pump_on[i] else 0.0

    # VS added to digester when screw pump runs
    if screw_pump_on[i] and substrate_lvl[i-1] < LEVEL_HIGH:
        vs_added   = FEED_PUMP_FLOW * dt_h * 1000 * vs_frac_today
        vs_active += vs_added
        substrate_lvl[i] = substrate_lvl[i-1] + (FEED_PUMP_FLOW*dt_h/DIGESTER_VOL)*LEVEL_MAX*0.8
    else:
        substrate_lvl[i] = substrate_lvl[i-1]

    # Digestate pump (M-07) - removes digestate on schedule
    digest_pump_on[i] = 1 if (in_window(h, DIGESTATE_TIMES_H, DIGESTATE_DUR_M)
                              and substrate_lvl[i] > LEVEL_SET) else 0
    if digest_pump_on[i]:
        # v2.1: same volume -> level conversion as feeding
        substrate_lvl[i] = max(LEVEL_LOW, substrate_lvl[i]
                               - (DIGESTATE_FLOW*dt_h/DIGESTER_VOL)*LEVEL_MAX*0.8)

    # ── STEP 4: BIOGAS SUPPLY TO CHILLER (from gas holder) ───────────────────
    # v2.1: chiller draws from the gas holder according to cold-room demand
    demand_f     = np.clip((T_cell[i-1]-T_CELL_SETPOINT)/4+0.5, 0.2, 1.0)
    VG1[i]       = min(demand_f * VG_MAX, gas_holder_m3[i-1]/dt_h*0.5)
    VG1[i]       = np.clip(VG1[i], 0, 3.0)
    chiller_on   = VG1[i] > VG_MIN

    # ── STEP 5: CHILLER OUTPUTS (hot water + cooling) ─────────────────────────
    if chiller_on:
        Q_heat_kw[i]  = VG1[i] * BIOGAS_LHV_KW
        cop_deg       = max(0, (TH4_DESIGN - Th4[i-1]) * COP_DEGRADATION)
        COP_act[i]    = max(0.3, COP_NOMINAL - cop_deg)
        TH1[i]        = TH1_NOMINAL*(VG1[i]/1.2)**0.25 + np.random.normal(0, NOISE_T)
        TH1[i]        = np.clip(TH1[i], 40, 65)
        VH1[i]        = FLOW_H_NOMINAL*(VG1[i]/1.2)**0.5
        Q_hw_kw[i]    = (VH1[i]*1000*4.18*max(0, TH1[i]-Th4[i-1]))/3600
        Q_cool_kw[i]  = Q_heat_kw[i] * COP_act[i]   # v2.1: demand already sets VG1
        CH1[i]        = 1
        CC1[i]        = 1
        CC2[i]        = 1 if demand_f > 0.7 else 0
        fm            = 0.5 + 0.5*demand_f
        VC1[i]        = FLOW_C_NOMINAL*fm + np.random.normal(0, NOISE_F)
        VC2[i]        = max(0, FLOW_C_NOMINAL*0.5*demand_f + np.random.normal(0, NOISE_F))
        TC1[i]        = TC1_NOMINAL + (1-demand_f)*2 + np.random.normal(0, NOISE_T)
        TC4[i]        = TC4_NOMINAL + demand_f*1.5   + np.random.normal(0, NOISE_T)
        TC6[i]        = TC1[i] + 0.8 + np.random.normal(0, NOISE_T)
        TC7[i]        = TC4[i] - 0.8 + np.random.normal(0, NOISE_T)
        Pc1[i]        = 1.5*(0.9+0.1*demand_f) + np.random.normal(0, 0.02)
        Pg1[i]        = 2.0*(VG1[i]/1.2)        + np.random.normal(0, 0.02)
    else:
        TH1[i]  = T_amb + np.random.normal(0, NOISE_T)
        TC1[i]  = TC4[i] = TC6[i] = TC7[i] = T_amb + np.random.normal(0, NOISE_T)
        COP_act[i] = 0.0

    # ── STEP 6: SUBSTRATE TEMPERATURE (hot water coil — KEY COUPLING) ─────────
    T_prev = T_sub1[i-1]
    Q_coil[i]  = UA_COIL * max(0, TH1[i] - T_prev)
    Q_loss     = UA_DIGESTER * (T_prev - T_amb)
    backup_heat_on[i] = 1 if T_prev < BACKUP_ON_TEMP else 0
    Q_backup   = BACKUP_HEATER_KW if backup_heat_on[i] else 0.0
    mass_sub   = max(100, substrate_lvl[i]/LEVEL_MAX * DIGESTER_VOL * 1000)
    dT         = (Q_coil[i] + Q_backup - Q_loss)*dt_h*3600 / (mass_sub*4.0)
    T_sub1[i]  = T_prev + dT            # v2.1: noise only on the measured output
    T_sub2[i]  = T_sub1[i] - 0.3
    TI_15[i]   = T_sub1[i] - 1.5 + np.random.normal(0, NOISE_T)
    TI_16[i]   = T_sub1[i] - 0.5 + np.random.normal(0, NOISE_T)

    # Hot water return temperature (Th4) — feeds back to COP next step
    if VH1[i] > 0:
        dT_hw   = (Q_coil[i]*3600) / (VH1[i]*1000*4.18)
        Th4[i]  = np.clip(TH1[i] - dT_hw, T_amb, TH1[i])
    else:
        Th4[i]  = T_amb

    # ── STEP 7: BIOGAS PRODUCTION (Arrhenius kinetics) ───────────────────────
    tf          = np.clip(THETA**(T_sub1[i]-T_REF), 0.5, 1.5)
    vs_consumed = HYDROLYSIS_K * vs_active * tf * dt_h
    vs_active   = max(0, vs_active - vs_consumed)
    diurnal     = 1.0 + 0.15*np.sin(2*np.pi*(h-10)/24)
    FIT_13_raw[i] = max(0, vs_consumed*YIELD_COEFF/dt_h*diurnal + np.random.normal(0, NOISE_F))
    T_biogas_d[i] = T_sub1[i] - 2.0 + np.random.normal(0, NOISE_T)

    # ── STEP 8: GAS LINE (H2S Adsorber → Dehumidifier → Measurements) ────────
    h2s_valve[i]       = 1   # normally open during operation
    biogas_after_h2s[i]= FIT_13_raw[i] * h2s_valve[i]
    # Dehumidifier removes moisture: small volume loss
    biogas_after_dh[i] = biogas_after_h2s[i] * (1 - DEHUMIDIFIER_LOSS)

    # Biogas measurements
    FIT_13[i] = np.clip(biogas_after_dh[i], 0, 16)
    TI_14[i]  = T_biogas_d[i] - 1.0 + np.random.normal(0, NOISE_T)
    PI_06_3[i]= max(0, 15 + 8*FIT_13[i] + np.random.normal(0, NOISE_P))
    PI_11[i]  = PI_06_3[i]*0.97 + np.random.normal(0, NOISE_P)
    PI_14[i]  = PI_11[i]*0.95   + np.random.normal(0, NOISE_P)

    # ── STEP 9: BLOWER ────────────────────────────────────────────────────────
    blower_on[i]  = 1 if PI_06_3[i] > BLOWER_P_THRESHOLD else 0
    blower_flow[i]= FIT_13[i]*BLOWER_FLOW_COEFF if blower_on[i] else 0.0

    # ── STEP 10: GAS HOLDER ───────────────────────────────────────────────────
    holder_in   = blower_flow[i] * dt_h
    holder_out  = VG1[i] * dt_h
    # Safety flare if holder gets too full
    holder_frac = gas_holder_m3[i-1] / GAS_HOLDER_VOL
    if holder_frac > TORCH_TRIGGER_FRAC:
        torch_on[i]   = 1
        torch_flow[i] = max(0, blower_flow[i] - VG1[i])  # excess burned off
        holder_in    -= torch_flow[i]*dt_h
    gas_holder_m3[i] = np.clip(gas_holder_m3[i-1]+holder_in-holder_out, 0, GAS_HOLDER_VOL)
    gas_holder_LI[i] = gas_holder_m3[i]/GAS_HOLDER_VOL*100 + np.random.normal(0, 0.3)
    gas_holder_P[i]  = HOLDER_P_NOMINAL*(gas_holder_m3[i]/GAS_HOLDER_VOL) + np.random.normal(0, NOISE_P)

    # ── STEP 11: SUBSTRATE LEVEL AND ALARMS ──────────────────────────────────
    substrate_lvl[i] -= (vs_consumed/(DIGESTER_VOL*1000*FEED_VS_FRAC))*LEVEL_MAX*0.01
    substrate_lvl[i]  = np.clip(substrate_lvl[i], 0, LEVEL_MAX)
    LAHH_06[i] = 1 if substrate_lvl[i] >= LEVEL_MAX  else 0
    LAH_06[i]  = 1 if substrate_lvl[i] >= LEVEL_HIGH else 0
    LAL_06[i]  = 1 if substrate_lvl[i] <= LEVEL_LOW  else 0

    # ── STEP 12: COLD STORAGE CELL ───────────────────────────────────────────
    q_leak      = UA_CELL*(T_amb - T_cell[i-1])
    dT_cell     = (q_leak - Q_cool_kw[i])*dt_h*3600/(CELL_MASS*CP_CELL)
    T_cell[i]   = np.clip(T_cell[i-1]+dT_cell, -2, 30)

# ══════════════════════════════════════════════════════════════════════════════
# ASSEMBLE DATAFRAME
# ══════════════════════════════════════════════════════════════════════════════
df = pd.DataFrame({
    "timestamp"          : timestamps,
    # Mixing Tank
    "grinder_M01_on"     : grinder_on,
    "load_cells_kg"      : np.round(load_cells_kg, 1),
    "slurry_pump_M02_on" : slurry_pump_on,
    "slurry_flow_m3h"    : np.round(slurry_flow, 3),
    # Holding Tank
    "holding_vol_m3"     : np.round(holding_vol_m3, 3),
    "stirrer_M03_on"     : stirrer_M03_on,
    "LI_03_pct"          : np.round(holding_LI, 1),
    "FSDL_03"            : holding_FSDL,
    "FSDH_03"            : holding_FSDH,
    "feed_pump_M04_on"   : feed_pump_on,
    "FIT_04"             : np.round(FIT_04, 3),
    # Screw Pump
    "screw_pump_on"      : screw_pump_on,
    "screw_inv_hz"       : np.round(screw_inv_hz, 1),
    # Biodigester
    "TI_06_1"            : np.round(T_sub1 + np.random.normal(0, NOISE_T, n_steps), 2),
    "TI_06_2"            : np.round(T_sub2 + np.random.normal(0, NOISE_T, n_steps), 2),
    "TI_06_4"            : np.round(T_biogas_d, 2),
    "LIT_06"             : np.round(substrate_lvl + np.random.normal(0, NOISE_L, n_steps), 2),
    "LAHH_06"            : LAHH_06,
    "LAH_06"             : LAH_06,
    "LAL_06"             : LAL_06,
    "backup_heater_on"   : backup_heat_on,
    "Q_coil_kW"          : np.round(Q_coil, 3),
    "TI_15"              : np.round(TI_15, 2),
    "TI_16"              : np.round(TI_16, 2),
    "digest_pump_M07_on" : digest_pump_on,
    # Gas Line
    "h2s_valve_open"     : h2s_valve,
    "FIT_13_raw"         : np.round(FIT_13_raw, 3),
    "FIT_13"             : np.round(FIT_13, 3),
    "TI_14"              : np.round(TI_14, 2),
    "PI_06_3"            : np.round(PI_06_3, 2),
    "PI_11"              : np.round(PI_11, 2),
    "PI_14"              : np.round(PI_14, 2),
    # Blower
    "blower_on"          : blower_on,
    "blower_flow_m3h"    : np.round(blower_flow, 3),
    # Gas Holder
    "gas_holder_m3"      : np.round(gas_holder_m3, 3),
    "gas_holder_LI_pct"  : np.round(gas_holder_LI, 1),
    "gas_holder_P_mbar"  : np.round(gas_holder_P, 2),
    # Torch
    "torch_on"           : torch_on,
    "torch_flow_m3h"     : np.round(torch_flow, 3),
    # Chiller
    "VG1"                : np.round(VG1, 3),
    "VH1"                : np.round(VH1, 3),
    "VC1"                : np.round(VC1, 3),
    "VC2"                : np.round(VC2, 3),
    "TH1"                : np.round(TH1, 2),
    "Th4"                : np.round(Th4 + np.random.normal(0, NOISE_T, n_steps), 2),
    "TC1"                : np.round(TC1, 2),
    "TC4"                : np.round(TC4, 2),
    "TC6"                : np.round(TC6, 2),
    "TC7"                : np.round(TC7, 2),
    "Pc1"                : np.round(Pc1, 3),
    "Pg1"                : np.round(Pg1, 3),
    "CH1"                : CH1,
    "CC1"                : CC1,
    "CC2"                : CC2,
    "COP_actual"         : np.round(COP_act, 3),
    "Q_heating_kW"       : np.round(Q_heat_kw, 3),
    "Q_cooling_kW"       : np.round(Q_cool_kw, 3),
    "Q_hotwater_kW"      : np.round(Q_hw_kw, 3),
    # Cold Cell
    "T_cell_C"           : np.round(T_cell + np.random.normal(0, 0.05, n_steps), 2),
    # External
    "ambient_temp_C"     : np.round(T_AMB, 2),
})

df = df.iloc[n_warm:].reset_index(drop=True)   # v2.1: drop warm-up period

out = Path("outputs") / f"full_coupled_simulation_{DURATION_DAYS}days_seed{args.seed}.csv"
out.parent.mkdir(parents=True, exist_ok=True)
df.to_csv(out, index=False)
print(f"Saved {len(df)} rows x {len(df.columns)} columns")

# ══════════════════════════════════════════════════════════════════════════════
# PLOTS
# ══════════════════════════════════════════════════════════════════════════════
dfp = df.iloc[:min(args.plot_days, DURATION_DAYS)*steps_per_day]
fig, axes = plt.subplots(7, 1, figsize=(16, 24), sharex=True)
fig.suptitle(f"KijaniBox Full Coupled System Simulation (first {len(dfp)//steps_per_day} of {DURATION_DAYS} days, 15-min resolution)\n"
             "Mixing Tank → Holding Tank → Biodigester → Gas Line → "
             "Gas Holder → Chiller → Cold Storage",
             fontsize=12, fontweight='bold', y=0.99)

def fmt(ax):
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%b %d\n%H:%M"))
    ax.grid(True, alpha=0.25)
    ax.legend(fontsize=7, loc='upper right', ncol=2)

# 1. Feedstock preparation
ax = axes[0]
ax.plot(dfp["timestamp"], dfp["load_cells_kg"],    color="#795548", lw=0.9, label="Load cells (kg) - Mixing Tank")
ax.plot(dfp["timestamp"], dfp["holding_vol_m3"]*100, color="#FF9800", lw=0.9, label="Holding Tank level ×100 (m³)")
ax.step(dfp["timestamp"], dfp["grinder_M01_on"]*50,  color="#F44336", lw=0.8, label="Grinder ON ×50", where='post')
ax.step(dfp["timestamp"], dfp["feed_pump_M04_on"]*80, color="#4CAF50", lw=0.8, label="Feed Pump ON ×80", where='post')
ax.set_ylabel("kg / m³ scaled")
ax.set_title("Feedstock Preparation: Mixing Tank → Holding Tank → Feed Pump (M-04)")
fmt(ax)

# 2. Biodigester substrate and temperature
ax = axes[1]
ax.plot(dfp["timestamp"], dfp["TI_06_1"], color="#2196F3", lw=0.9, label="TI_06_1 substrate temp")
ax.plot(dfp["timestamp"], dfp["TH1"],     color="#FF6F00", lw=0.9, label="TH1 hot water from chiller")
ax.plot(dfp["timestamp"], dfp["Th4"],     color="#FF6F00", lw=0.8, label="Th4 hot water return", linestyle="--")
ax.plot(dfp["timestamp"], dfp["ambient_temp_C"], color="#9E9E9E", lw=0.6, label="Ambient", linestyle=":")
ax.axhline(35, color="cyan",  linestyle=":", lw=0.8, label="35°C lower bound")
ax.axhline(37, color="red",   linestyle=":", lw=0.8, label="37°C upper bound")
ax.set_ylabel("°C")
ax.set_title("KEY COUPLING: Substrate temperature controlled by chiller hot water (TH1 → coil → Th4 feedback)")
fmt(ax)

# 3. Biogas production through gas line
ax = axes[2]
ax.plot(dfp["timestamp"], dfp["FIT_13_raw"], color="#4CAF50", lw=0.9, label="FIT_13 raw production")
ax.plot(dfp["timestamp"], dfp["FIT_13"],     color="#81C784", lw=0.9, label="FIT_13 after H2S+dehumidifier", linestyle="--")
ax.plot(dfp["timestamp"], dfp["blower_flow_m3h"], color="#9C27B0", lw=0.8, label="Blower output flow", linestyle="-.")
ax.set_ylabel("m³/h")
ax.set_title("Biogas Flow: Production → H2S Adsorber → Dehumidifier → Measurements → Blower")
fmt(ax)

# 4. Gas Holder and Torch
ax = axes[3]
ax.plot(dfp["timestamp"], dfp["gas_holder_m3"],    color="#6A1B9A", lw=0.9, label="Gas Holder volume (m³)")
ax.plot(dfp["timestamp"], dfp["gas_holder_P_mbar"]/10, color="#CE93D8", lw=0.8, label="Holder pressure /10 (mbar)", linestyle="--")
ax.step(dfp["timestamp"], dfp["torch_on"]*2, color="#FF1744", lw=0.9, label="Torch ON ×2 (safety flare)", where='post')
ax.plot(dfp["timestamp"], dfp["VG1"],        color="#FF9800", lw=0.8, label="VG1 to chiller (m³/h)", linestyle="-.")
ax.set_ylabel("m³ / mbar / m³h")
ax.set_title("Gas Holder: Buffer between Biodigester and Chiller | Safety Torch activation")
fmt(ax)

# 5. Chiller COP and energy flows
ax = axes[4]
ax.plot(dfp["timestamp"], dfp["Q_heating_kW"], color="#FF9800", lw=0.9, label="Q_heating biogas→chiller (kW)")
ax.plot(dfp["timestamp"], dfp["Q_hotwater_kW"],color="#F44336", lw=0.9, label="Q_hotwater to digester (kW)")
ax.plot(dfp["timestamp"], dfp["Q_cooling_kW"], color="#2196F3", lw=0.9, label="Q_cooling to cell (kW)")
ax2 = ax.twinx()
ax2.plot(dfp["timestamp"], dfp["COP_actual"], color="#4CAF50", lw=0.8, label="COP actual", linestyle="--")
ax2.set_ylabel("COP", color="#4CAF50")
ax2.set_ylim(0, 1.0)
ax.set_ylabel("kW")
ax.set_title("Chiller Energy Flows and Dynamic COP (degrades when Th4 return is cool)")
ax.legend(fontsize=7, loc='upper left', ncol=2)
ax2.legend(fontsize=7, loc='upper right')
ax.grid(True, alpha=0.25)
ax.xaxis.set_major_formatter(mdates.DateFormatter("%b %d\n%H:%M"))

# 6. Cold Storage Cell
ax = axes[5]
ax.plot(dfp["timestamp"], dfp["T_cell_C"], color="#00BCD4", lw=0.9, label="Cell temperature")
ax.plot(dfp["timestamp"], dfp["TC6"],      color="#80DEEA", lw=0.8, label="TC6 coil inlet", linestyle="--")
ax.plot(dfp["timestamp"], dfp["TC7"],      color="#B2EBF2", lw=0.8, label="TC7 coil outlet", linestyle=":")
ax.axhline(T_CELL_SETPOINT, color="red", linestyle=":", lw=0.8, label=f"Setpoint {T_CELL_SETPOINT}°C")
ax.set_ylabel("°C")
ax.set_title("Cold Storage Cell Temperature")
fmt(ax)

# 7. Substrate level and digestate
ax = axes[6]
ax.plot(dfp["timestamp"], dfp["LIT_06"], color="#9C27B0", lw=0.9, label="LIT_06 substrate level")
ax.step(dfp["timestamp"], dfp["screw_pump_on"]*50, color="#FF9800", lw=0.8, label="Screw pump ON ×50", where='post')
ax.step(dfp["timestamp"], dfp["digest_pump_M07_on"]*40, color="#F44336", lw=0.8, label="Digestate pump ×40", where='post')
ax.axhline(LEVEL_HIGH, color="orange", linestyle=":", lw=0.8, label=f"LAH {LEVEL_HIGH}")
ax.axhline(LEVEL_LOW,  color="red",    linestyle=":", lw=0.8, label=f"LAL {LEVEL_LOW}")
ax.set_ylabel("mbar")
ax.set_title("Substrate Level, Screw Pump Feeding Events, and Digestate Removal")
fmt(ax)

plt.tight_layout()
plot_dir = Path("outputs")
plot_dir.mkdir(parents=True, exist_ok=True)
plt.savefig(plot_dir / f"full_coupled_simulation_{DURATION_DAYS}days_seed{args.seed}_plot.png",
            dpi=150, bbox_inches="tight")
plt.close()
print("Plot saved.")
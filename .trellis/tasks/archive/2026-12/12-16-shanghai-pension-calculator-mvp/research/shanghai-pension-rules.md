# Shanghai Enterprise Employee & Flexible Employment Pension Rules Research

## 1. Core Formula (Post-1993 "新人", no 视同缴费年限)

In Shanghai, enterprise employees and flexible employment participants share the exact same basic pension calculation formula ("统账结合"):

$$\text{Monthly Pension} = \text{Basic Pension (基础养老金)} + \text{Personal Account Pension (个人账户养老金)}$$

*(Note: Employees who started working before the end of 1992 also have a Transitional Pension / 过渡性养老金; for MVP we should confirm whether to exclude or treat as optional.)*

### Basic Pension (基础养老金)
$$\text{Basic Pension} = \text{Retirement Year Calculation Base (计发基数)} \times \frac{1 + \text{Average Contribution Index (本人平均缴费指数)}}{2} \times \text{Total Contribution Years (累计缴费年限)} \times 1\%$$

- **Average Contribution Index**: Mean of `(annual contribution base / annual Shanghai social average wage)` across all contribution years. Range is bounded by `[0.6, 3.0]` per year.
- **Total Contribution Years**: Sum of enterprise contribution years + flexible employment contribution years (months converted to fractional years, e.g., `months / 12`).

### Personal Account Pension (个人账户养老金)
$$\text{Personal Account Pension} = \frac{\text{Personal Account Balance at Retirement (含本息)}}{\text{Divisor Months (计发月数)}}$$

- **Contribution into Personal Account**: **8%** of the monthly contribution base for BOTH enterprise employees (employee pays 8%, employer pays 16% to pooling fund) and flexible employment participants (participant pays 20% total: 8% to personal account, 12% to pooling fund).
- **Divisor Months (计发月数)** by retirement age (standard national table):
  - 50: 195, 51: 190, 52: 185, 53: 180, 54: 175
  - 55: 170, 56: 164, 57: 158, 58: 152, 59: 145
  - 60: 139, 61: 132, 62: 125, 63: 117, 64: 109, 65: 101

## 2. Shanghai Key Reference Parameters

- **2025 Pension Calculation Base (计发基数)**: 12,434 CNY/month
- **2026 Pension Calculation Base (计发基数)**: 12,577 CNY/month
- **Contribution Base Bounds**: 60% to 300% of Shanghai previous-year full-caliber social average wage (e.g., 2026 bounds ~7,546 to 37,731 CNY/month).
- **Personal Account Interest Rate (个人账户记账利率)**: Set nationally each year (historically ~2.6%–6% in recent years; editable assumption in calculator).

## 3. Flexible Employment Transition Nuances

- **Same Pension Formula**: Switching from enterprise employee to flexible employment does NOT change the pension formula or the 8% personal account credit rate.
- **Out-of-pocket Cost Difference**: Enterprise employee personally pays 8% of base; flexible employment participant personally pays 20% of base (8% personal account + 12% pooling fund).
- **Contribution Base Flexibility**: Flexible employment participants can choose any base between 60% and 300% of social average wage (commonly 60% minimum tier to reduce cash outflow, which lowers future average contribution index and personal account accumulation).
- **Retirement Age Impact (2025+ Gradual Delay Policy)**:
  - Statutory retirement age gradually delays starting Jan 1, 2025: Male 60→63, Female (orig 55) 55→58, Female (orig 50) 50→55.
  - Minimum contribution years gradually increase from 15 to 20 years starting in 2030 (+6 months per year).
  - Female workers (orig 50) who switch to flexible employment in Shanghai generally follow the 55-year-old track (and corresponding delayed age).

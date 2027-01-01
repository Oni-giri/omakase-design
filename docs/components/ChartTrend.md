# ChartTrend

Where a number is heading. Use it when the direction matters more than any one week.

```js
const chart = Omakase.chart(element, 'trend', { values: [3, 5, 4, 3, 7, 5, 6, 9, 10, 8, 7, 8], tone: 'blue', unit: 'week' });
chart.update(newData);
```

- `values` run oldest first and the last one is now. `unit` is `day`, `week` or `month` and sets the words in the readings.
- Smooth in Studio and Grove, straight in Signal and Atlas. The smooth line never rises above or dips below a real value.
- Holds a year of weeks. One series only; to compare two, use two charts on the same scale.

See it: [`examples/components/ChartTrend.html`](../../examples/components/ChartTrend.html)

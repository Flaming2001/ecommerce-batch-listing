// ERP extension: bijective matching of a verified PDD response to the visible SKU table.
type Option = { name: string; value: string };

type PageRow = { cells: { text: string }[] };

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Only ignore whitespace and equivalent Unicode composition; never guess aliases or values.
function normalized(value: string): string {
  return value.normalize('NFC').replace(/\s/gu, '');
}

function key(options: Option[]): string {
  return JSON.stringify(
    options.map((option) => [normalized(option.name), normalized(option.value)]).sort(),
  );
}

function optionsFromResponse(response: unknown): Option[] {
  if (!record(response) || !Array.isArray(response.spec) || response.spec.length > 2)
    throw Error('后台规格响应不完整，未导出');
  const options = response.spec.map((option) => {
    if (
      !record(option) ||
      typeof option.parent_name !== 'string' ||
      typeof option.spec_name !== 'string' ||
      !normalized(option.parent_name) ||
      !normalized(option.spec_name)
    )
      throw Error('后台规格名称或规格值缺失，未导出');
    return { name: option.parent_name.trim(), value: option.spec_name.trim() };
  });
  if (new Set(options.map((option) => normalized(option.name))).size !== options.length)
    throw Error('后台存在重复规格类型，未导出');
  return options;
}

export function matchCollectedSkuRows(
  headers: string[],
  rows: PageRow[],
  declaredNames: string[],
  captured: unknown[],
): { options: Option[]; responseIndex: number }[] {
  if (!rows.length || rows.length !== captured.length)
    throw Error('后台响应与页面规格数量不同，未导出');

  const responseOptions = captured.map(optionsFromResponse);
  const names = responseOptions[0].map((option) => option.name);
  const expectedNames = names.map(normalized).sort();
  const diagnostic = `页面已识别规格：${declaredNames.join(' / ') || '无'}；后台规格：${names.join(' / ') || '无'}`;
  for (const options of responseOptions) {
    if (
      JSON.stringify(options.map((option) => normalized(option.name)).sort()) !==
      JSON.stringify(expectedNames)
    )
      throw Error(`后台规格维度不一致，未导出（${diagnostic}）`);
  }
  // A fixed color dimension can have no "规格类型" input. Supplement only if every
  // verified response lists the same dimension and that dimension has exactly one table column.
  if (
    new Set(declaredNames.map(normalized)).size !== declaredNames.length ||
    declaredNames.some((name) => !expectedNames.includes(normalized(name)))
  )
    throw Error(`页面与后台规格类型不一致，未导出（${diagnostic}）`);
  const columns = names
    .map((name) => {
      const indexes = headers.flatMap((header, i) =>
        normalized(header) === normalized(name) ? [i] : [],
      );
      if (indexes.length !== 1)
        throw Error(`规格列未能唯一读取：${name}（${diagnostic}）`);
      return { name, index: indexes[0] };
    })
    .sort((a, b) => a.index - b.index);

  const byCombination = new Map<string, number>();
  responseOptions.forEach((options, index) => {
    const combination = key(options);
    if (byCombination.has(combination))
      throw Error('后台存在重复或仅空白不同的规格组合，未导出');
    byCombination.set(combination, index);
  });
  const used = new Set<number>();
  const matched = rows.map((row) => {
    const options = columns.map(({ name, index }) => {
      const value = row.cells[index]?.text;
      if (typeof value !== 'string' || !normalized(value)) throw Error('页面规格值未完整读取');
      return { name, value };
    });
    const responseIndex = byCombination.get(key(options));
    if (responseIndex === undefined || used.has(responseIndex))
      throw Error(`库存响应与页面规格未能唯一对应（${diagnostic}）`);
    used.add(responseIndex);
    // Preserve the actual server-provided names/values, ordered as the visible columns.
    const canonicalOptions = columns.map(({ name }) => {
      const option = responseOptions[responseIndex].find(
        (candidate) => normalized(candidate.name) === normalized(name),
      );
      if (!option) throw Error('后台规格列不完整，未导出');
      return option;
    });
    return { options: canonicalOptions, responseIndex };
  });
  if (used.size !== captured.length) throw Error('存在未对应的库存响应，未导出');
  return matched;
}

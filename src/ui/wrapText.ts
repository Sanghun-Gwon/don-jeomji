/** 띄어쓰기에서 줄을 나눈다. measure는 글의 너비를 잰다. */
export function wrapText(value: string, width: number, measure: (s: string) => number): string[] {
  return value.split('\n').flatMap((para) => {
    const lines: string[] = [];
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && measure(next) > width) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    return [...lines, line];
  });
}

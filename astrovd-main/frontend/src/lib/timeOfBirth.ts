export interface HourInputResult {
  hour: string;
  minute?: string;
  focusMinute: boolean;
}

/**
 * Processes a raw hour input change for a 12-hour (01-12) Time of Birth field.
 */
export function processHourInput(rawInput: string): HourInputResult | null {
  const digits = rawInput.replace(/[^0-9]/g, '');
  if (digits === '') {
    return { hour: '', focusMinute: false };
  }

  // Handle pasted 3+ digits (e.g. "1211", "0905", "123")
  if (digits.length >= 3) {
    const firstTwo = parseInt(digits.slice(0, 2), 10);
    if (firstTwo >= 1 && firstTwo <= 12) {
      const restMin = digits.slice(2, 4);
      const minRes = processMinuteInput(restMin);
      return {
        hour: String(firstTwo).padStart(2, '0'),
        minute: minRes ? minRes.minute : '',
        focusMinute: true,
      };
    }
    const firstOne = parseInt(digits[0], 10);
    if (firstOne >= 1 && firstOne <= 9) {
      const restMin = digits.slice(1, 3);
      const minRes = processMinuteInput(restMin);
      return {
        hour: `0${firstOne}`,
        minute: minRes ? minRes.minute : '',
        focusMinute: true,
      };
    }
    return null;
  }

  if (digits.length === 1) {
    const d = parseInt(digits, 10);
    if (d === 0) {
      // Wait for second digit 1-9
      return { hour: '0', focusMinute: false };
    }
    if (d === 1) {
      // Wait for second digit (10, 11, 12) or fast-typist 3-9
      return { hour: '1', focusMinute: false };
    }
    // 2..9 -> pad to 02..09 and move focus to minute immediately
    return { hour: `0${d}`, focusMinute: true };
  }

  // digits.length === 2
  const num = parseInt(digits, 10);
  if (digits === '00') {
    // "00" is not accepted
    return null;
  }
  if (num >= 1 && num <= 12) {
    return { hour: String(num).padStart(2, '0'), focusMinute: true };
  }
  // 13..19 -> hour becomes "01", second digit starts minute box
  if (digits[0] === '1') {
    const secondDigit = digits[1];
    const minRes = processMinuteInput(secondDigit);
    return {
      hour: '01',
      minute: minRes ? minRes.minute : secondDigit,
      focusMinute: true,
    };
  }
  // 20..99 -> first digit becomes "02".."09", second digit starts minute box
  const firstDigit = digits[0];
  const secondDigit = digits[1];
  const minRes = processMinuteInput(secondDigit);
  return {
    hour: `0${firstDigit}`,
    minute: minRes ? minRes.minute : secondDigit,
    focusMinute: true,
  };
}

export function processHourBlur(hour: string): string {
  const digits = (hour || '').replace(/[^0-9]/g, '');
  if (!digits || digits === '0' || digits === '00') return '';
  const num = parseInt(digits, 10);
  if (isNaN(num) || num < 1 || num > 12) return '';
  return String(num).padStart(2, '0');
}

export interface MinuteInputResult {
  minute: string;
}

/**
 * Processes a raw minute input change for a 00-59 Time of Birth field.
 */
export function processMinuteInput(rawInput: string): MinuteInputResult | null {
  const digits = rawInput.replace(/[^0-9]/g, '');
  if (digits === '') {
    return { minute: '' };
  }

  if (digits.length === 1) {
    const d = parseInt(digits, 10);
    if (d >= 0 && d <= 5) {
      return { minute: digits };
    }
    // 6..9 -> "06".."09" immediately
    return { minute: `0${d}` };
  }

  // 2+ digits: take first 2
  const two = digits.slice(0, 2);
  const num = parseInt(two, 10);
  if (num >= 0 && num <= 59) {
    return { minute: two };
  }
  // > 59 not accepted
  return null;
}

export function processMinuteBlur(minute: string): string {
  const digits = (minute || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  const num = parseInt(digits, 10);
  if (isNaN(num) || num < 0 || num > 59) return '';
  return String(num).padStart(2, '0');
}

export function formatTimeOfBirth(
  tobHour: string,
  tobMinute: string,
  tobPeriod: 'AM' | 'PM',
): string {
  const hClean = processHourBlur(tobHour);
  const mClean = processMinuteBlur(tobMinute);
  if (!hClean && !mClean) return '';
  const h = hClean || '12';
  const m = mClean || '00';
  return `${h}:${m} ${tobPeriod}`;
}

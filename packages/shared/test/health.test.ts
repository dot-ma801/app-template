import { describe, expect, it } from 'vitest';
import { HealthResponseSchema } from '@/health';

describe('HealthResponseSchema', () => {
  it('status が ok の疎通確認レスポンスを受け入れる', () => {
    // Arrange
    const input = {
      status: 'ok',
      message: 'Backend is running',
    };

    // Act
    const result = HealthResponseSchema.parse(input);

    // Assert
    expect(result).toEqual(input);
  });

  it('status が ok 以外の場合は検証エラーになる', () => {
    // Arrange
    const input = {
      status: 'ng',
      message: 'Backend is down',
    };

    // Act & Assert
    expect(() => HealthResponseSchema.parse(input)).toThrow();
  });

  it('message が欠けている場合は検証エラーになる', () => {
    // Arrange
    const input = {
      status: 'ok',
    };

    // Act & Assert
    expect(() => HealthResponseSchema.parse(input)).toThrow();
  });
});

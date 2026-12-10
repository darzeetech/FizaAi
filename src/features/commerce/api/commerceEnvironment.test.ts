import { commerceEnvironment } from './commerceEnvironment';

const stage = 'https://backend.stage.darzeeapp.com/';
const production = 'https://backend.darzeeapp.com/';

describe('commerce environment', () => {
  it('accepts only official HTTPS API origins', () => {
    expect(commerceEnvironment(stage)).toBe('stage');
    expect(commerceEnvironment(production)).toBe('production');
    expect(commerceEnvironment('http://backend.darzeeapp.com')).toBeNull();
    expect(commerceEnvironment('https://backend.darzeeapp.com.example.org')).toBeNull();
    expect(commerceEnvironment('https://backend.darzeeapp.com:444')).toBeNull();
    expect(commerceEnvironment('https://backend.darzeeapp.com/other')).toBeNull();
    expect(commerceEnvironment('https://user@backend.darzeeapp.com')).toBeNull();
  });
});

import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from './App';

describe('App', () => {
  it('renders and shows the persistent prototype banner', () => {
    render(<App />);
    expect(screen.getAllByText(/Prototype: simulated data and scoring\./i).length).toBeGreaterThan(0);
  });
  it('simple 2-section home + separate login page', () => {
    render(<App />);
    expect(screen.getByText(/Log in/i)).toBeInTheDocument(); // link to separate login
    expect(screen.queryByText(/Launch Demo/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Enter as Candidate/i)).not.toBeInTheDocument(); // login is separate
  });
});

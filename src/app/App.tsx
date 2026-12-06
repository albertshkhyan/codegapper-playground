import { useEffect } from 'react';
import { AppLayout } from './components/AppLayout';
import { useGapStore } from '../store/useGapStore';

function App() {
  const setInputCode = useGapStore((state) => state.setInputCode);
  const generateGaps = useGapStore((state) => state.generateGaps);

  useEffect(() => {
    const exampleCode = `async function loadProfile(userId) {
  const response = await fetch(\`/api/users/\${userId}\`);
  if (!response.ok) {
    throw new Error('Could not load profile');
  }

  const user = await response.json();
  const roles = user.roles.filter((role) => role.active);

  return {
    name: user.name.trim(),
    isAdmin: roles.some((role) => role.name === 'admin'),
  };
}`;
    setInputCode(exampleCode);
    setTimeout(() => {
      generateGaps();
    }, 100);
  }, [setInputCode, generateGaps]);

  return <AppLayout />;
}

export default App;

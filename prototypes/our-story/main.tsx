import { createRoot } from 'react-dom/client';
import '../../app/globals.css';
import './fonts/fonts.css';
import { OurStoryOpening } from './OurStoryOpening';

const root = document.getElementById('root');

if (root) createRoot(root).render(<OurStoryOpening />);

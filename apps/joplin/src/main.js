import { createApp } from 'vue';
import App from './App.vue';
import '../../obsidian/src/style.css';
import '../../browser/src/style.css';
import './style.css';

document.body.classList.add('svgdiagram-modal');
createApp(App).mount('#app');

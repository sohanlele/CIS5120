import { TopNav } from '../components/TopNav';
import { DemoBar } from '../components/DemoControls';

export function HelloWorld() {
  return (
    <>
      <TopNav />
      <main className="page">
        <h1 className="t-h1">Hello world</h1>
      </main>
      <DemoBar />
    </>
  );
}

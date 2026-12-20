import { useEffect, useState } from 'react';
import { Visi, createVisi } from 'visi-react';

export default function Avatar({ thinking, complete, matched }: { thinking: boolean; complete: boolean; matched: boolean }) {
  const [face] = useState(() => createVisi({ figure: 'visitor', colours: { tint: '#B3362D' } }));
  useEffect(() => {
    if (thinking) face.think();
    else {
      face.idle();
      face.feel(complete ? 'delighted' : 'warm');
      if (matched) face.accent('soft-nod');
    }
  }, [thinking, complete, matched, face]);
  return <Visi visi={face} />;
}

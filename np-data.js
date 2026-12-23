/* NeuroPrint content bank, shared by the quiz, region checks, flashcards and teacher tools.

   QUESTIONS  topic: a region id or 'neurons'; tier 1 = foundations, 2 = advanced.
              The FIRST answer is the correct one. Pages shuffle before showing.
   GLOSSARY   deck: 'regions' | 'neurons' | 'clinical' | 'methods'                      */
(function () {
  const TOPICS = {
    prefrontal:    { name: 'Prefrontal Cortex',    href: 'prefrontal-cortex.html' },
    frontal:       { name: 'Frontal Lobe',         href: 'frontal-lobe.html' },
    motor:         { name: 'Motor Cortex',         href: 'motor_cortex.html' },
    somatosensory: { name: 'Somatosensory Cortex', href: 'somatosensory_cortex.html' },
    parietal:      { name: 'Parietal Lobe',        href: 'parietal.html' },
    temporal:      { name: 'Temporal Lobe',        href: 'temporal.html' },
    occipital:     { name: 'Occipital Lobe',       href: 'occipital.html' },
    callosum:      { name: 'Corpus Callosum',      href: 'corpus_callosum.html' },
    cerebellum:    { name: 'Cerebellum',           href: 'cerebellum.html' },
    brainstem:     { name: 'Brainstem',            href: 'brainstem.html' },
    neurons:       { name: 'Neurons and signals',  href: 'neuron_lab.html' }
  };

  const Q = (topic, tier, q, a, why) => ({ topic, tier, q, a, why });
  const QUESTIONS = [
    /* ---- prefrontal ---- */
    Q('prefrontal', 1, 'You keep a phone number in mind just long enough to dial it. What is this ability called?', ['Working memory', 'Muscle memory', 'Reflex memory', 'Long-term memory'], 'Working memory holds a small amount of information while you use it. The prefrontal cortex is central to it.'),
    Q('prefrontal', 1, 'Where on the brain is the prefrontal cortex?', ['At the very front, behind the forehead', 'At the very back, above the cerebellum', 'Low on the side, near the ear', 'Deep in the middle, under the callosum'], 'It is the front part of the frontal lobe, everything ahead of the motor and premotor areas.'),
    Q('prefrontal', 1, 'Which everyday moment leans most on the prefrontal cortex?', ['Finishing homework before opening a game', 'Blinking when dust hits your eye', 'Feeling that a mug is warm', 'Hearing a door slam'], 'Holding back an impulse to reach a later goal is executive control, the prefrontal cortex’s specialty.'),
    Q('prefrontal', 2, 'A patient keeps sorting cards by color long after the rule has changed to shape. What is this called?', ['Perseveration', 'Aphasia', 'Ataxia', 'Neglect'], 'Perseveration means sticking with a rule after it stops working. It is typical of dorsolateral prefrontal damage and is measured with the Wisconsin Card Sorting Test.'),
    Q('prefrontal', 2, 'Why might a teenager understand a risk perfectly well but still take it?', ['Prefrontal control circuits are still maturing', 'The occipital lobe has not formed yet', 'Teenagers have no working memory', 'The corpus callosum is missing'], 'Prefrontal connections keep being pruned and myelinated into the mid-twenties, later than sensory and motor areas.'),
    Q('prefrontal', 2, 'How does dopamine affect prefrontal working memory?', ['Too little or too much both make it worse', 'More dopamine always makes it better', 'Dopamine has no effect on it', 'It only works when dopamine is absent'], 'Performance follows an inverted-U curve, with a best level in the middle.'),

    /* ---- frontal ---- */
    Q('frontal', 1, 'Which lobe is the largest?', ['Frontal lobe', 'Parietal lobe', 'Temporal lobe', 'Occipital lobe'], 'The frontal lobe makes up roughly a third of the cerebral cortex.'),
    Q('frontal', 1, 'Which lobe contains the motor cortex?', ['Frontal lobe', 'Parietal lobe', 'Occipital lobe', 'Temporal lobe'], 'The motor cortex is the last strip of the frontal lobe, right before the parietal lobe begins.'),
    Q('frontal', 1, 'Broca’s area helps you do what?', ['Produce speech', 'See color', 'Keep your balance', 'Feel temperature'], 'Broca’s area, usually in the left frontal lobe, helps plan and produce speech.'),
    Q('frontal', 2, 'A patient understands everything said to him but speaks in short, effortful phrases: “Want… coffee… now.” What does he most likely have?', ['Broca’s aphasia', 'Wernicke’s aphasia', 'Prosopagnosia', 'Amnesia'], 'Comprehension is mostly spared but speech is slow and broken. That points to the left frontal lobe.'),
    Q('frontal', 2, 'What separates the frontal lobe from the parietal lobe?', ['The central sulcus', 'The lateral (Sylvian) fissure', 'The longitudinal fissure', 'The calcarine sulcus'], 'The central sulcus runs between them, with motor cortex in front and somatosensory cortex behind.'),
    Q('frontal', 2, 'What does the premotor cortex mainly do?', ['Prepares and sequences movements', 'Detects light and dark', 'Controls the heartbeat', 'Stores the names of objects'], 'Premotor areas sit in front of the motor cortex and help set up a movement before it is launched.'),

    /* ---- motor ---- */
    Q('motor', 1, 'You decide to wave with your right hand. Which motor cortex sends the command?', ['The left one', 'The right one', 'Both equally', 'Neither; the cerebellum does'], 'Most motor fibers cross to the other side in the lower brainstem, so the left cortex moves the right hand.'),
    Q('motor', 1, 'On the motor cortex map, why are the hands so big?', ['They need very precise control', 'They are the largest body part', 'They are closest to the brain', 'They have the strongest muscles'], 'The map is scaled by precision of control, not by size.'),
    Q('motor', 1, 'The motor cortex sits directly in front of which area?', ['The somatosensory cortex', 'The cerebellum', 'The occipital lobe', 'The brainstem'], 'The central sulcus is all that separates “move” from “feel”.'),
    Q('motor', 2, 'The main pathway from the motor cortex to the spinal cord is the…', ['Corticospinal tract', 'Optic tract', 'Corpus callosum', 'Arcuate fasciculus'], 'Its name says where it goes: cortex to spine. Most of it crosses in the medulla.'),
    Q('motor', 2, 'A stroke damages the top, inner edge of the right motor cortex. Which body part is weakest?', ['Left leg and foot', 'Left side of the face', 'Right hand', 'Right leg and foot'], 'Legs and feet are mapped at the top and down into the midline, and control is crossed.'),
    Q('motor', 2, 'After months of piano practice, what tends to happen in motor cortex?', ['The finger maps change and expand', 'The finger maps slowly disappear', 'New lobes form in the brain', 'Nothing measurable changes at all'], 'Repeated skilled movement reshapes cortical maps. This is one form of neuroplasticity.'),

    /* ---- somatosensory ---- */
    Q('somatosensory', 1, 'Which sensation is handled by the somatosensory cortex?', ['The texture of sandpaper', 'The color of a leaf', 'The pitch of a flute', 'The smell of coffee'], 'Touch, pressure, temperature, pain and body position all arrive here.'),
    Q('somatosensory', 1, 'Why can your fingertips feel finer detail than your back?', ['They have more touch receptors and more cortex', 'They sit farther away from the brain', 'Their skin is thicker than elsewhere', 'They are warmer than other skin'], 'Dense receptors feed a large area of cortex, which gives finer resolution.'),
    Q('somatosensory', 1, 'The somatosensory cortex is at the front edge of which lobe?', ['Parietal lobe', 'Frontal lobe', 'Temporal lobe', 'Occipital lobe'], 'It is the postcentral gyrus, the first strip of the parietal lobe.'),
    Q('somatosensory', 2, 'A patient can feel a key in her hand but cannot tell what it is without looking. What is this called?', ['Astereognosis', 'Ataxia', 'Hemianopia', 'Aphasia'], 'Astereognosis is the loss of recognition by touch, even though basic feeling is present.'),
    Q('somatosensory', 2, 'Which structure relays touch signals to the somatosensory cortex?', ['Thalamus', 'Hippocampus', 'Amygdala', 'Pituitary gland'], 'Nearly all senses pass through the thalamus on the way to cortex. Smell is the exception.'),
    Q('somatosensory', 2, 'Knowing where your arm is with your eyes closed is called…', ['Proprioception', 'Prosopagnosia', 'Perseveration', 'Plasticity'], 'Sensors in muscles and joints report body position. That report is proprioception.'),

    /* ---- parietal ---- */
    Q('parietal', 1, 'You reach for a glass without knocking it over. Which lobe worked out where it was?', ['Parietal lobe', 'Temporal lobe', 'Occipital lobe alone', 'Brainstem'], 'The parietal lobe turns sight and body position into a plan for reaching.'),
    Q('parietal', 1, 'What does the parietal lobe do with the different senses?', ['Combines them into a map of space', 'Blocks all but one of them', 'Stores them as permanent memories', 'Turns them into speech'], 'Combining sight, touch and body position gives you a sense of where things are.'),
    Q('parietal', 1, 'Which lobe sits directly behind the frontal lobe, at the top of the brain?', ['Parietal lobe', 'Occipital lobe', 'Temporal lobe', 'Cerebellum'], 'Frontal, then parietal, then occipital, going front to back along the top.'),
    Q('parietal', 2, 'A patient draws a clock with all twelve numbers squeezed onto the right half. Where is the damage?', ['Right parietal lobe', 'Left parietal lobe', 'Left occipital lobe', 'Cerebellum'], 'This is hemispatial neglect: attention to the left side of space is lost after right parietal damage.'),
    Q('parietal', 2, 'How is neglect different from blindness on one side?', ['The eyes see, but attention ignores that side', 'The eyes are damaged on that side', 'Only colors are missing on that side', 'There is no difference'], 'Neglect is a failure of attention, not of sight. Patients often do not notice that anything is missing.'),
    Q('parietal', 2, 'The visual “where” pathway runs from the occipital lobe to the…', ['Parietal lobe', 'Temporal lobe', 'Brainstem', 'Cerebellum'], 'The dorsal stream to parietal cortex handles location and action. The ventral stream to temporal cortex handles identity.'),

    /* ---- temporal ---- */
    Q('temporal', 1, 'Which structure inside the temporal lobe is needed to form new memories?', ['Hippocampus', 'Pons', 'Motor cortex', 'Medulla'], 'Without a working hippocampus, new experiences do not become lasting memories.'),
    Q('temporal', 1, 'A song comes on and you recognize it. Which lobe processed the sound first?', ['Temporal lobe', 'Occipital lobe', 'Parietal lobe', 'Frontal lobe'], 'The primary auditory cortex is on the upper surface of the temporal lobe.'),
    Q('temporal', 1, 'Which structure is best known for its role in fear and emotional memory?', ['Amygdala', 'Cerebellum', 'Medulla', 'Pineal gland'], 'The amygdala sits just in front of the hippocampus, inside the temporal lobe.'),
    Q('temporal', 2, 'A patient speaks smoothly, but the words make no sense, and he does not follow what others say. What is this?', ['Wernicke’s aphasia', 'Broca’s aphasia', 'Ataxia', 'Alexia'], 'Fluent but empty speech with poor comprehension points to Wernicke’s area, usually in the left temporal lobe.'),
    Q('temporal', 2, 'After surgery on both hippocampi, patient H.M. could no longer…', ['Form new lasting memories', 'Understand speech', 'Recall his childhood', 'Learn any new motor skill'], 'He kept older memories and could still learn motor skills, which showed that memory is not one single system.'),
    Q('temporal', 2, 'Someone sees faces clearly but cannot recognize them, even family members. Which area is affected?', ['Fusiform gyrus', 'Broca’s area', 'Precentral gyrus', 'Medulla'], 'This is prosopagnosia. The fusiform gyrus runs along the underside of the temporal lobe.'),

    /* ---- occipital ---- */
    Q('occipital', 1, 'Which part of the brain is farthest from the eyes, yet does the seeing?', ['Occipital lobe', 'Prefrontal cortex', 'Frontal lobe', 'Temporal pole'], 'Signals travel the full length of the brain to reach the visual cortex at the back.'),
    Q('occipital', 1, 'A hard knock to the back of the head can make you “see stars”. Why?', ['It jolts the visual cortex', 'It damages the eyelids', 'It moves the eyeballs', 'It shuts off the brainstem'], 'Visual cortex neurons that fire for any reason are experienced as light.'),
    Q('occipital', 1, 'Which of these is processed in the occipital lobe?', ['Edges, color and motion', 'Pitch and rhythm', 'Hunger and thirst', 'Balance and posture'], 'The visual cortex breaks an image into simple features and builds up from there.'),
    Q('occipital', 2, 'The left occipital lobe is damaged. What is lost?', ['The right half of the visual field in both eyes', 'All vision in the left eye', 'All vision in the right eye', 'The left half of the visual field in both eyes'], 'Each hemisphere sees the opposite half of the world, through both eyes. Losing it is called hemianopia.'),
    Q('occipital', 2, 'Which stop in the thalamus relays signals from the eyes to the visual cortex?', ['Lateral geniculate nucleus', 'Hippocampus', 'Basal ganglia', 'Reticular formation'], 'The path is retina, optic nerve, lateral geniculate nucleus, then primary visual cortex.'),
    Q('occipital', 2, 'About how long after a flash does the human visual cortex begin to respond?', ['About 50 to 60 thousandths of a second', 'About 1 or 2 thousandths of a second', 'About half of one second', 'About two full seconds'], 'Scalp recordings put the first response at about 56 milliseconds (Foxe and Simpson, 2002).'),

    /* ---- callosum ---- */
    Q('callosum', 1, 'What is the corpus callosum made of?', ['Bundles of nerve fibers', 'Thin plates of bone', 'Layers of muscle', 'Clear brain fluid'], 'It is white matter: about 200 million axons running from one hemisphere to the other.'),
    Q('callosum', 1, 'Why can you only see the corpus callosum when the model is opened?', ['It is buried between the two halves', 'It is too small for the eye to see', 'It is as clear as glass', 'It sits outside the skull'], 'It arches across the midline, deep in the gap between the hemispheres.'),
    Q('callosum', 1, 'What would two hemispheres with no connection struggle to do?', ['Share what each one knows', 'Keep the heart beating', 'Grow new skin', 'Digest food'], 'Each half would keep working, but information would not pass directly from one to the other.'),
    Q('callosum', 2, 'What is the rounded back end of the corpus callosum called?', ['Splenium', 'Genu', 'Fornix', 'Rostrum'], 'The splenium carries mostly visual and temporal-lobe fibers. The genu is the front bend.'),
    Q('callosum', 2, 'In a classic split-brain test, a key is flashed on the far left of the screen. What does the patient typically say?', ['“I didn’t see anything”', '“A key”', '“Something on the left, a key”', '“I am blind”'], 'The left view goes to the right hemisphere, which usually cannot speak. The left hand can still pick out the key.'),
    Q('callosum', 2, 'Which medical problem was callosotomy developed to treat?', ['Severe epilepsy', 'Color blindness', 'Migraine', 'Hearing loss'], 'Cutting the bridge stops some seizures from spreading across both hemispheres.'),

    /* ---- cerebellum ---- */
    Q('cerebellum', 1, 'What does the cerebellum do for a movement?', ['Makes it smooth and well timed', 'Decides when to start it', 'Feels its temperature', 'Puts a name to it'], 'The motor cortex launches the movement. The cerebellum corrects its timing and force.'),
    Q('cerebellum', 1, 'Where is the cerebellum?', ['At the back, tucked under the occipital lobes', 'At the front, just behind the eyes', 'At the very top of the head', 'Inside the upper spinal cord'], 'It sits below the occipital lobes and behind the brainstem.'),
    Q('cerebellum', 1, 'Learning to ride a bike relies heavily on which part of the brain?', ['Cerebellum', 'Occipital lobe', 'Broca’s area', 'Pineal gland'], 'The cerebellum compares what you meant to do with what happened, and adjusts the next try.'),
    Q('cerebellum', 2, 'Clumsy, unsteady movement caused by cerebellar damage is called…', ['Ataxia', 'Aphasia', 'Amnesia', 'Agnosia'], 'Muscles are still strong in ataxia. The coordination is what fails.'),
    Q('cerebellum', 2, 'The left side of the cerebellum is damaged. Which side of the body is clumsy?', ['The left side', 'The right side', 'Both sides equally', 'Neither side'], 'Unlike the motor cortex, each half of the cerebellum serves its own side, because its pathways cross twice.'),
    Q('cerebellum', 2, 'About what share of the brain’s neurons are in the cerebellum?', ['About 80 percent', 'About 1 percent', 'About 10 percent', 'About 30 percent'], 'Cell counts found about 69 billion of roughly 86 billion neurons there, mostly tiny granule cells (Azevedo and colleagues, 2009).'),

    /* ---- brainstem ---- */
    Q('brainstem', 1, 'What are the three parts of the brainstem, from top to bottom?', ['Midbrain, pons, medulla', 'Pons, medulla, midbrain', 'Medulla, pons, midbrain', 'Thalamus, pons, spinal cord'], 'The midbrain is highest. The medulla joins the spinal cord.'),
    Q('brainstem', 1, 'You are asleep and still breathing. Which part of the brain keeps that going?', ['Brainstem', 'Prefrontal cortex', 'Occipital lobe', 'Motor cortex'], 'Centers in the medulla and pons set the breathing rhythm without any conscious effort.'),
    Q('brainstem', 1, 'Every signal between your brain and your legs passes through the…', ['Brainstem', 'Corpus callosum', 'Occipital lobe', 'Hippocampus'], 'The brainstem is the only route between the brain and the spinal cord.'),
    Q('brainstem', 2, 'Which brainstem network keeps you awake and alert?', ['Reticular activating system', 'Arcuate fasciculus', 'Corticospinal tract', 'Fusiform gyrus'], 'Damage to this network can cause coma even when the cortex is unhurt.'),
    Q('brainstem', 2, 'Where do most motor fibers cross to the opposite side of the body?', ['In the medulla', 'In the corpus callosum', 'In the cerebellum', 'In the occipital lobe'], 'The crossing is the decussation of the pyramids, at the bottom of the medulla.'),
    Q('brainstem', 2, 'Which part of the brainstem contains the superior and inferior colliculi?', ['Midbrain', 'Pons', 'Medulla', 'None of them'], 'The colliculi help turn your eyes and head toward sudden sights and sounds.'),

    /* ---- neurons ---- */
    Q('neurons', 1, 'Which part of a neuron carries the signal away from the cell body?', ['Axon', 'Dendrite', 'Nucleus', 'Receptor'], 'Dendrites collect signals. The axon sends one on.'),
    Q('neurons', 1, 'What does myelin do?', ['Speeds up the signal along the axon', 'Stores memories in the cell body', 'Makes new neurotransmitter', 'Feeds sugar to the neuron'], 'Myelin insulates the axon so the signal can jump from gap to gap.'),
    Q('neurons', 1, 'How does a message usually cross from one neuron to the next?', ['As a chemical released into the gap', 'As blood flowing between them', 'As a sound wave', 'By the cells touching and merging'], 'The electrical signal triggers the release of neurotransmitter into the synapse.'),
    Q('neurons', 1, 'What is an action potential?', ['A brief electrical spike along the axon', 'A muscle getting stronger with use', 'A plan to make a movement', 'A type of brain cell'], 'It is a rapid flip in voltage that travels the length of the axon.'),
    Q('neurons', 1, 'Which chemical messenger tells muscles to contract?', ['Acetylcholine', 'Melatonin', 'Insulin', 'Adrenaline only'], 'Motor neurons release acetylcholine where they meet a muscle.'),
    Q('neurons', 1, 'What are the raised ridges on the brain’s surface called?', ['Gyri', 'Sulci', 'Synapses', 'Ventricles'], 'Gyri are the ridges and sulci are the grooves between them. One of each: gyrus, sulcus.'),
    Q('neurons', 1, 'What is neuroplasticity?', ['The brain changing with experience', 'A plastic coating on nerves', 'Loss of all brain cells with age', 'A kind of brain scan'], 'Connections strengthen, weaken and reorganize throughout life.'),
    Q('neurons', 2, 'A neuron gets a stimulus just below threshold. What happens?', ['No spike at all', 'A half-size spike', 'A slower spike', 'A spike in the opposite direction'], 'Action potentials are all-or-none. Below threshold, the voltage simply drifts back to rest.'),
    Q('neurons', 2, 'What brings the voltage back down after the peak of a spike?', ['Potassium ions leaving the cell', 'Sodium ions entering the cell', 'Calcium ions entering the cell', 'Glucose leaving the cell'], 'Sodium channels shut themselves and potassium flows out, which returns the inside to negative.'),
    Q('neurons', 2, 'Right after a spike, a neuron cannot fire again for a moment. What is this called?', ['The refractory period', 'The resting potential', 'Summation', 'Reuptake'], 'Sodium channels need time to reset. It also keeps the signal moving one way.'),
    Q('neurons', 2, 'A stronger stimulus makes a neuron…', ['Fire more often', 'Fire taller spikes', 'Fire faster-moving spikes', 'Fire backward'], 'Spike height stays about the same, so strength is signaled by how often the neuron fires.'),
    Q('neurons', 2, 'In multiple sclerosis, what is damaged?', ['The myelin around axons', 'The bones of the skull', 'The retina only', 'The muscles themselves'], 'Without intact myelin, signals slow down or fail to arrive.'),
    Q('neurons', 2, 'Many small inputs arrive together and push a neuron to threshold. What is this called?', ['Spatial summation', 'Saltatory conduction', 'Perseveration', 'Depletion'], 'Inputs at different places add up. Rapid inputs at one place add up too, which is temporal summation.'),
    Q('neurons', 2, 'What does the blood-brain barrier do?', ['Keeps many toxins in the blood out of the brain', 'Separates the left and right hemispheres', 'Stops all blood from reaching the brain', 'Holds the brain in place in the skull'], 'Tightly joined cells in the brain’s blood vessels control what gets through.')
  ];

  const G = (deck, term, def, link) => ({ id: term.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''), deck, term, def, link });
  const GLOSSARY = [
    G('regions', 'Prefrontal cortex', 'The front of the frontal lobe. Plans ahead, holds information in mind and controls impulses.', 'prefrontal-cortex.html'),
    G('regions', 'Frontal lobe', 'The largest lobe. Handles decisions, planning, speech production and voluntary movement.', 'frontal-lobe.html'),
    G('regions', 'Motor cortex', 'Strip at the back of the frontal lobe that sends commands to muscles on the opposite side of the body.', 'motor_cortex.html'),
    G('regions', 'Somatosensory cortex', 'Strip at the front of the parietal lobe that receives touch, temperature, pain and body position.', 'somatosensory_cortex.html'),
    G('regions', 'Parietal lobe', 'Combines the senses into a map of space and guides attention and reaching.', 'parietal.html'),
    G('regions', 'Temporal lobe', 'Processes sound, understands language and helps form memories.', 'temporal.html'),
    G('regions', 'Occipital lobe', 'Processes vision. It sits at the very back of the brain.', 'occipital.html'),
    G('regions', 'Corpus callosum', 'Thick bridge of about 200 million nerve fibers joining the two hemispheres.', 'corpus_callosum.html'),
    G('regions', 'Splenium', 'The rounded back end of the corpus callosum. Carries mostly visual and temporal-lobe fibers.', 'corpus_callosum.html'),
    G('regions', 'Cerebellum', 'Coordinates balance, timing and smooth movement. Holds about 80 percent of the brain’s neurons.', 'cerebellum.html'),
    G('regions', 'Brainstem', 'Midbrain, pons and medulla. Runs breathing, heart rate and wakefulness.', 'brainstem.html'),
    G('regions', 'Medulla', 'Lowest part of the brainstem. Controls breathing, heart rate and blood pressure.', 'brainstem.html'),
    G('regions', 'Hippocampus', 'Curved structure inside the temporal lobe, needed to form new lasting memories.', 'temporal.html'),
    G('regions', 'Amygdala', 'Small cluster inside the temporal lobe that helps process fear and emotion.', 'temporal.html'),
    G('regions', 'Thalamus', 'Deep relay station. Almost every sense except smell passes through it on the way to cortex.'),
    G('regions', 'Hypothalamus', 'Small region under the thalamus. Regulates hunger, thirst, temperature and hormones.'),
    G('regions', 'Broca’s area', 'Region of the left frontal lobe (in most people) that helps produce speech.', 'frontal-lobe.html'),
    G('regions', 'Wernicke’s area', 'Region of the left temporal lobe (in most people) that helps understand language.', 'temporal.html'),
    G('regions', 'Cortex', 'The folded outer layer of the brain, a few millimeters thick, made mostly of cell bodies.'),
    G('regions', 'Gyrus', 'A raised ridge on the brain’s surface. Plural: gyri.'),
    G('regions', 'Sulcus', 'A groove between two ridges on the brain’s surface. Plural: sulci.'),
    G('regions', 'Hemisphere', 'One half of the brain, left or right.', 'split_brain.html'),
    G('regions', 'Contralateral', 'On the opposite side. The left motor cortex controls the contralateral (right) hand.', 'body_map.html'),
    G('regions', 'Medial', 'Toward the middle. The flat cut face of the model shows the medial view.', 'brain_3d.html'),
    G('regions', 'Homunculus', 'A map of the body laid out along the motor or somatosensory cortex, scaled by precision.', 'body_map.html'),
    G('neurons', 'Neuron', 'A nerve cell that receives, processes and sends signals.', 'neuron_lab.html'),
    G('neurons', 'Dendrite', 'Branching part of a neuron that receives signals from other cells.', 'neuron_lab.html'),
    G('neurons', 'Axon', 'Long fiber that carries a signal away from the cell body.', 'neuron_lab.html'),
    G('neurons', 'Myelin', 'Fatty insulation around many axons that lets signals travel much faster.', 'neuron_lab.html'),
    G('neurons', 'Node of Ranvier', 'Small gap in the myelin where the signal is refreshed before jumping ahead.', 'neuron_lab.html'),
    G('neurons', 'Synapse', 'The junction where one neuron passes a signal to another, usually across a tiny gap.', 'neuron_lab.html'),
    G('neurons', 'Neurotransmitter', 'Chemical messenger released into a synapse.', 'neuron_lab.html'),
    G('neurons', 'Action potential', 'A brief, all-or-none electrical spike that travels down an axon.', 'neuron_lab.html'),
    G('neurons', 'Resting potential', 'The voltage of a neuron at rest, about −65 to −70 millivolts inside compared with outside.', 'neuron_lab.html'),
    G('neurons', 'Threshold', 'The voltage a neuron must reach to fire a spike.', 'neuron_lab.html'),
    G('neurons', 'Depolarization', 'The inside of a neuron becoming less negative. Sodium rushing in causes the rising phase of a spike.', 'neuron_lab.html'),
    G('neurons', 'Refractory period', 'Short pause after a spike when a neuron cannot fire again, or needs a stronger push.', 'neuron_lab.html'),
    G('neurons', 'Summation', 'Many small inputs adding together to reach threshold.', 'neuron_lab.html'),
    G('neurons', 'Reuptake', 'A neuron pulling its neurotransmitter back in after release, which ends the signal.'),
    G('neurons', 'Dopamine', 'Neurotransmitter involved in movement, motivation and learning from reward.'),
    G('neurons', 'Serotonin', 'Neurotransmitter involved in mood, sleep and appetite.'),
    G('neurons', 'Acetylcholine', 'Neurotransmitter that makes muscles contract. Also involved in attention and memory.'),
    G('neurons', 'GABA', 'The brain’s main inhibitory neurotransmitter. It makes neurons less likely to fire.'),
    G('neurons', 'Glutamate', 'The brain’s main excitatory neurotransmitter. It makes neurons more likely to fire.'),
    G('neurons', 'Glial cell', 'Support cell of the nervous system. Some make myelin, some feed neurons, some clean up.'),
    G('neurons', 'White matter', 'Brain tissue made mostly of myelinated axons. The corpus callosum is white matter.', 'corpus_callosum.html'),
    G('neurons', 'Gray matter', 'Brain tissue made mostly of cell bodies, such as the cortex.'),
    G('neurons', 'Neuroplasticity', 'The brain’s ability to change its connections with experience.'),
    G('clinical', 'Aphasia', 'Loss of language ability from brain damage, in speaking, understanding or both.', 'temporal.html'),
    G('clinical', 'Ataxia', 'Unsteady, poorly coordinated movement, often from cerebellar damage.', 'cerebellum.html'),
    G('clinical', 'Hemispatial neglect', 'Failing to notice one side of space, usually the left, after parietal damage.', 'parietal.html'),
    G('clinical', 'Hemianopia', 'Loss of half of the visual field in both eyes.', 'occipital.html'),
    G('clinical', 'Prosopagnosia', 'Being unable to recognize faces, even familiar ones.', 'temporal.html'),
    G('clinical', 'Astereognosis', 'Being unable to identify an object by touch alone.', 'somatosensory_cortex.html'),
    G('clinical', 'Amnesia', 'Loss of memory. In anterograde amnesia, new lasting memories cannot form.', 'temporal.html'),
    G('clinical', 'Hemiparesis', 'Weakness on one side of the body.', 'motor_cortex.html'),
    G('clinical', 'Perseveration', 'Repeating a response or rule after it stops working.', 'prefrontal-cortex.html'),
    G('clinical', 'Stroke', 'Brain damage caused by a blocked or burst blood vessel. It is a medical emergency.'),
    G('clinical', 'Epilepsy', 'A condition of repeated seizures caused by bursts of abnormal brain activity.'),
    G('clinical', 'Multiple sclerosis', 'A disease in which the immune system damages myelin in the brain and spinal cord.', 'neuron_lab.html'),
    G('clinical', 'Split-brain', 'Having the corpus callosum cut, so the hemispheres cannot share information directly.', 'split_brain.html'),
    G('methods', 'EEG', 'Recording the brain’s electrical activity from the scalp. Excellent timing, rough location.'),
    G('methods', 'fMRI', 'Scan that tracks blood oxygen to show which areas are active. Good location, slow timing.'),
    G('methods', 'MRI', 'Scan that uses magnets to image the brain’s structure in detail.'),
    G('methods', 'Lesion study', 'Learning what a region does from what is lost when it is damaged.', 'case_files.html'),
    G('methods', 'Blind spot', 'Small gap in each eye’s view where the optic nerve leaves. The brain fills it in.', 'perception_lab.html'),
    G('methods', 'Stroop effect', 'Slower naming of ink color when the word spells a different color.', 'perception_lab.html')
  ];

  /* unbiased shuffle; pass a seeded generator to repeat an order */
  function shuffle(list, rand = Math.random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function seeded(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  window.NP = { TOPICS, QUESTIONS, GLOSSARY, shuffle, seeded };
})();

const unsplash = id => `https://images.unsplash.com/photo-${id}?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=NHwxMjA3fDA&ixlib=rb-4.1.0&q=80&w=400`;

const demoMenu = {
  poha: {
    image: unsplash('1789991184412-c29c9dfa2b39'),
    description: 'Flattened rice tossed with turmeric, onion, peanuts, curry leaves and a bright squeeze of lime.',
    preparationTime: 12,
    ingredients: ['Flattened rice', 'Onion', 'Peanuts', 'Potato', 'Curry leaves', 'Mustard seeds', 'Turmeric', 'Lime'],
    preparationSteps: ['Rinse and drain the flattened rice until just tender.', 'Temper mustard seeds, curry leaves and peanuts, then cook the onion and potato with turmeric.', 'Fold in the rice, warm through and finish with lime.'],
  },
  'aloo paratha': {
    image: unsplash('1580064003296-29deb3521370'),
    description: 'Whole-wheat flatbread filled with spiced potato and griddled until golden.',
    preparationTime: 18,
    ingredients: ['Whole-wheat flour', 'Potato', 'Coriander', 'Cumin', 'Chilli', 'Ghee'],
    preparationSteps: ['Knead the flour into a soft dough and prepare a mashed, seasoned potato filling.', 'Fill and roll each dough portion into a flatbread.', 'Cook on a hot griddle with a little ghee until both sides are golden.'],
  },
  'idli sambar': {
    image: unsplash('1741376509109-e9edd6f24f5f'),
    description: 'Soft steamed rice cakes served with lentil-and-vegetable sambar.',
    preparationTime: 20,
    ingredients: ['Idli batter', 'Lentils', 'Tomato', 'Drumstick', 'Tamarind', 'Sambar spices'],
    preparationSteps: ['Steam the fermented idli batter in moulds until set.', 'Cook lentils and vegetables with tamarind and sambar spices.', 'Serve the hot idli alongside the sambar.'],
  },
  'veg thali': {
    image: unsplash('1794468507547-1c193172d3c2'),
    description: 'A meal plate with rice, lentils, seasonal vegetable curry and accompaniments.',
    preparationTime: 30,
    ingredients: ['Rice', 'Lentils', 'Seasonal vegetables', 'Whole-wheat flour', 'Spices', 'Fresh salad'],
    preparationSteps: ['Cook the rice and prepare a seasoned lentil dish.', 'Make a vegetable curry and cook flatbread if included.', 'Arrange with the salad and available accompaniments.'],
  },
  'rajma chawal': {
    image: unsplash('1668236534990-73c4ed23043c'),
    description: 'Kidney bean curry simmered with tomato and spices, served over rice.',
    preparationTime: 35,
    ingredients: ['Kidney beans', 'Rice', 'Tomato', 'Onion', 'Ginger', 'Garlic', 'Cumin', 'Garam masala'],
    preparationSteps: ['Soak and cook the kidney beans until tender.', 'Prepare an onion, tomato and spice masala, then simmer the beans in it.', 'Serve the curry with freshly cooked rice.'],
  },
  'chole bhature': {
    image: unsplash('1788602564560-9bcbf0f9acb6'),
    description: 'Spiced chickpea curry paired with puffed, golden bhatura.',
    preparationTime: 35,
    ingredients: ['Chickpeas', 'Tomato', 'Onion', 'Chole spices', 'Flour', 'Yogurt', 'Oil'],
    preparationSteps: ['Cook soaked chickpeas until tender and simmer them in an onion-tomato spice gravy.', 'Prepare a soft bhatura dough and let it rest.', 'Roll and fry the bhatura until puffed, then serve with the chole.'],
  },
  'veg biryani': {
    image: unsplash('1644677867331-03f28942e35c'),
    description: 'Fragrant basmati rice layered with vegetables, herbs and whole spices.',
    preparationTime: 35,
    ingredients: ['Basmati rice', 'Mixed vegetables', 'Onion', 'Yogurt', 'Mint', 'Biryani spices'],
    preparationSteps: ['Par-cook the rice with whole spices.', 'Cook the vegetables with onion, herbs and biryani seasoning.', 'Layer rice and vegetables, cover and steam until the flavours come together.'],
  },
  samosa: {
    image: unsplash('1601050690597-df0568f70950'),
    description: 'Crisp pastry filled with spiced potatoes and peas.',
    preparationTime: 25,
    ingredients: ['Flour', 'Potato', 'Green peas', 'Cumin', 'Ginger', 'Seasoning', 'Oil'],
    preparationSteps: ['Prepare a firm pastry dough and a spiced potato-and-pea filling.', 'Shape the dough around the filling and seal the edges.', 'Fry until crisp and golden.'],
  },
  'veg sandwich': {
    image: unsplash('1540713434306-58505cf1b6fc'),
    description: 'Toasted bread layered with crisp vegetables and chutney.',
    preparationTime: 10,
    ingredients: ['Bread', 'Cucumber', 'Tomato', 'Onion', 'Chutney', 'Butter'],
    preparationSteps: ['Slice the vegetables and spread chutney on the bread.', 'Layer the vegetables between the slices.', 'Toast until warm and crisp, then serve.'],
  },
  maggi: {
    image: unsplash('1612929633738-8fe44f7ec841'),
    description: 'Quick masala noodles tossed with vegetables and aromatic spice.',
    preparationTime: 10,
    ingredients: ['Instant noodles', 'Noodle seasoning', 'Onion', 'Tomato', 'Mixed vegetables'],
    preparationSteps: ['Saute the onion, tomato and vegetables until just tender.', 'Add water, noodles and the seasoning.', 'Simmer until the noodles are cooked and most of the liquid is absorbed.'],
  },
  'french fries': {
    image: unsplash('1630384060421-cb20d0e0649d'),
    description: 'Golden-cut potato fries, lightly seasoned.',
    preparationTime: 15,
    ingredients: ['Potato', 'Oil', 'Salt'],
    preparationSteps: ['Cut the potatoes into even sticks and dry them well.', 'Fry until crisp and golden.', 'Drain and season while warm.'],
  },
  'masala chai': {
    image: unsplash('1683533698664-12ee473e8c9d'),
    description: 'Black tea simmered with milk, ginger and warming spices.',
    preparationTime: 8,
    ingredients: ['Black tea', 'Milk', 'Water', 'Ginger', 'Cardamom', 'Sugar'],
    preparationSteps: ['Simmer water with crushed ginger and cardamom.', 'Add tea and simmer briefly, then add milk and sugar.', 'Strain into cups and serve hot.'],
  },
  'cold coffee': {
    image: unsplash('1461023058943-07fcbe16d735'),
    description: 'Chilled milk and coffee blended with a touch of sweetness.',
    preparationTime: 5,
    ingredients: ['Milk', 'Coffee', 'Sugar', 'Ice'],
    preparationSteps: ['Dissolve the coffee in a small amount of water.', 'Blend with chilled milk, sugar and ice until smooth.', 'Pour into a chilled glass and serve.'],
  },
  'fresh lime soda': {
    image: unsplash('1634976245495-443328555f70'),
    description: 'Fresh lime juice topped with sparkling soda and a sweet-salty finish.',
    preparationTime: 4,
    ingredients: ['Lime', 'Soda water', 'Sugar', 'Black salt', 'Ice'],
    preparationSteps: ['Squeeze fresh lime into a glass and stir in sugar and black salt.', 'Add ice and top with chilled soda water.', 'Stir gently and serve immediately.'],
  },
  'gulab jamun': {
    image: unsplash('1681476747916-8a8fc7e2001e'),
    description: 'Soft milk-solid dumplings soaked in cardamom-scented syrup.',
    preparationTime: 30,
    ingredients: ['Milk solids', 'Flour', 'Milk', 'Sugar', 'Cardamom', 'Oil or ghee'],
    preparationSteps: ['Make a soft dough with milk solids, flour and a little milk, then shape into small balls.', 'Fry gently until evenly golden.', 'Soak the warm dumplings in cardamom sugar syrup before serving.'],
  },
  brownie: {
    image: unsplash('1636743715220-d8f8dd900b87'),
    description: 'Rich cocoa brownie with a tender, fudgy crumb.',
    preparationTime: 35,
    ingredients: ['Flour', 'Cocoa', 'Sugar', 'Butter', 'Milk', 'Baking powder'],
    preparationSteps: ['Mix the dry ingredients, then stir in melted butter and milk to make a smooth batter.', 'Spread the batter in a lined baking tin.', 'Bake until the centre is just set, then cool before slicing.'],
  },
};

function keyFor(name) {
  return String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function getMenuSample(item) {
  return demoMenu[keyFor(item?.name)] || null;
}

export function getMenuFallbackImage(item) {
  return getMenuSample(item)?.image || '';
}

export function getMenuImage(item) {
  return item?.image?.trim() || getMenuFallbackImage(item);
}

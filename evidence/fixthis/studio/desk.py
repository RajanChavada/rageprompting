from seats import available
from poster import hour

groups = [('paid', 4), ('hold', 2), ('cancelled', 2)]
print('Seats left', available(10, groups))
print('Next class', hour(12))
print('Check in at the side entrance')

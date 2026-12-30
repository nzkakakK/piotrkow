"""Uruchom python3 tools/test_zatoki.py po zainstalowaniu shapely."""
import math
import unittest
from shapely.geometry import box, Polygon
from zatoki import przedluz_rzad


def rzad(start, z=0, kat=math.pi/2, par=False):
    return [(start + i*2.6, z, kat, par) for i in range(4)]


class Zatoki(unittest.TestCase):
    def setUp(self):
        self.p = box(-2, -3, 21, 3)
        self.a = rzad(0)
        self.b = rzad(10.4)

    def test_podzial_drogi(self):
        self.assertEqual(przedluz_rzad([self.a, self.b], self.p, Polygon()), self.a + self.b)

    def test_przeszkoda_i_koniec_parkingu(self):
        self.assertEqual(przedluz_rzad([self.a, self.b], box(-2,-3,18,3), box(10,-1,11,1)),
                         self.a + self.b[1:3])

    def test_bez_dubli_i_innych_kierunkow(self):
        for inne in [rzad(.1), rzad(11, z=1), rzad(11, kat=0), rzad(11, par=True), []]:
            self.assertEqual(przedluz_rzad([self.a, inne], self.p, Polygon()), self.a)

    def test_pusty(self):
        self.assertEqual(przedluz_rzad([], self.p, Polygon()), [])


if __name__ == '__main__':
    unittest.main()

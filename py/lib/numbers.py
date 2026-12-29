"""Kinds of numbers for isinstance"""
from abc import ABCMeta as _M
class Number(metaclass=_M): _needs_ = (int, float, "*")
class Complex(Number): _needs_ = (int, float, "*")
class Real(Complex): _needs_ = (int, float, "*")
class Rational(Real): _needs_ = (int, "*")
class Integral(Rational): _needs_ = (int, "*")

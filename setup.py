import os
from setuptools import setup

def package_data(pkg, roots):
    """Generic function to find package_data."""
    data = []
    for root in roots:
        for dirname, _, files in os.walk(os.path.join(pkg, root)):
            for fname in files:
                data.append(os.path.relpath(os.path.join(dirname, fname), pkg))
    return {pkg: data}

setup(
    name='la-sortable-xblock',
    version='0.1.0',
    description='A sortable ordering problem XBlock for Open edX that integrates with React frontends.',
    packages=[
        'la_sortable',
    ],
    install_requires=[
        'XBlock',
    ],
    entry_points={
        'xblock.v1': [
            'la_sortable = la_sortable.la_sortable:SortableXBlock',
        ]
    },
    package_data=package_data("la_sortable", ["static", "public"]),
)

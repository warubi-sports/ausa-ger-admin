
import { University } from '../types';

export const UNIVERSITIES: University[] = [
    // --- NCAA D1 ---
    {
        id: 'D1-Duke',
        name: 'Duke University',
        division: 'NCAA D1',
        conference: 'ACC',
        state: 'NC',
        city: 'Durham',
        cost: { outOfState: 77069, currency: 'USD' },
        academics: { avgGpa: 4.13, avgSatMath: 775, avgSatRead: 745, acceptanceRate: 0.07 },
        size: 6609,
        setting: 'Suburban',
        coaches: [
            { name: 'John Kerr', role: 'Head Coach', email: 'jjk21@duke.edu' },
            { name: 'Michael Brady', role: 'Associate Head Coach', email: 'michael.brady@duke.edu' },
            { name: 'Kyle Johnston', role: 'Assistant Coach', email: 'kyle.johnston@duke.edu' }
        ]
    },
    {
        id: 'D1-UNC',
        name: 'University of North Carolina at Chapel Hill',
        division: 'NCAA D1',
        conference: 'ACC',
        state: 'NC',
        city: 'Chapel Hill',
        cost: { outOfState: 51725, currency: 'USD' },
        academics: { avgGpa: 4.39, avgSatMath: 700, avgSatRead: 685, acceptanceRate: 0.24 },
        size: 18522,
        setting: 'College Town',
        coaches: [
            { name: 'Carlos Somoano', role: 'Head Coach', email: 'csomoano@uncaa.unc.edu' },
            { name: 'Grant Porter', role: 'Assistant Coach', email: 'gtporter@uncaa.unc.edu' }
        ]
    },
    {
        id: 'D1-Clemson',
        name: 'Clemson University',
        division: 'NCAA D1',
        conference: 'ACC',
        state: 'SC',
        city: 'Clemson',
        cost: { outOfState: 55872, currency: 'USD' },
        academics: { avgGpa: 4.43, avgSatMath: 650, avgSatRead: 650, acceptanceRate: 0.62 },
        size: 18599,
        setting: 'College Town',
        coaches: [
            { name: 'Mike Noonan', role: 'Head Coach', email: 'msoccer@clemson.edu' },
            { name: 'Phil Jones', role: 'Assistant Coach', email: 'msoccer@clemson.edu' }
        ]
    },
    {
        id: 'D1-Stanford',
        name: 'Stanford University',
        division: 'NCAA D1',
        conference: 'ACC', // Recent realignment
        state: 'CA',
        city: 'Palo Alto',
        cost: { outOfState: 78218, currency: 'USD' },
        academics: { avgGpa: 3.96, avgSatMath: 760, avgSatRead: 735, acceptanceRate: 0.04 },
        size: 7034,
        setting: 'Suburban',
        coaches: [
            { name: 'Jeremy Gunn', role: 'Head Coach', email: 'smsoccer@stanford.edu' },
            { name: 'Drew Hutchins', role: 'Associate Head Coach', email: 'smsoccer@stanford.edu' }
        ]
    },
    {
        id: 'D1-Akron',
        name: 'University of Akron',
        division: 'NCAA D1',
        conference: 'Big East', // Soccer conference
        state: 'OH',
        city: 'Akron',
        cost: { outOfState: 33581, currency: 'USD' },
        academics: { avgGpa: 3.77, avgSatMath: 560, avgSatRead: 550, acceptanceRate: 0.73 },
        size: 17417,
        setting: 'Urban',
        coaches: [
            { name: 'Jared Embick', role: 'Head Coach', email: 'embick@uakron.edu' },
            { name: 'Ger Coppinger', role: 'Associate Head Coach', email: 'gcoppinger@uakron.edu' }
        ]
    },
    {
        id: 'D1-UAB',
        name: 'University of Alabama - Birmingham',
        division: 'NCAA D1',
        conference: 'AAC',
        state: 'AL',
        city: 'Birmingham',
        cost: { outOfState: 39462, currency: 'USD' },
        academics: { avgGpa: 3.83, avgSatMath: 595, avgSatRead: 614, acceptanceRate: 0.79 },
        size: 12369,
        setting: 'Urban',
        coaches: [
            { name: 'David Lilly', role: 'Head Coach', email: 'lillyd@uab.edu' },
            { name: 'Adam Reakes', role: 'Assistant Coach', email: 'acreakes@uab.edu' }
        ]
    },
    {
        id: 'D1-GCU',
        name: 'Grand Canyon University',
        division: 'NCAA D1',
        conference: 'WAC',
        state: 'AZ',
        city: 'Phoenix',
        cost: { outOfState: 32100, currency: 'USD' },
        academics: { avgGpa: 3.15, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.86 },
        size: 46297,
        setting: 'Urban',
        coaches: [
            { name: 'George Kiefer', role: 'Head Coach', email: 'george.kiefer@gcu.edu' },
            { name: 'Daniel De Oliveira', role: 'Associate Head Coach', email: 'daniel.deoliveira@gcu.edu' }
        ]
    },
    {
        id: 'D1-Creighton',
        name: 'Creighton University',
        division: 'NCAA D1',
        conference: 'Big East',
        state: 'NE',
        city: 'Omaha',
        cost: { outOfState: 58618, currency: 'USD' },
        academics: { avgGpa: 3.74, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.64 },
        size: 4203,
        setting: 'Urban',
        coaches: [
            { name: 'Johnny Torres', role: 'Head Coach', email: 'johnnytorres@creighton.edu' },
            { name: 'Mitch Kavanagh', role: 'Assistant Coach', email: 'mitchkavanagh@creighton.edu' }
        ]
    },
    {
        id: 'D1-Denver',
        name: 'University of Denver',
        division: 'NCAA D1',
        conference: 'Summit League',
        state: 'CO',
        city: 'Denver',
        cost: { outOfState: 71929, currency: 'USD' },
        academics: { avgGpa: 3.72, avgSatMath: 630, avgSatRead: 635, acceptanceRate: 0.59 },
        size: 5754,
        setting: 'Urban',
        coaches: [
            { name: 'Jamie Franks', role: 'Head Coach', email: 'denversoccer@du.edu' },
            { name: 'Brad Franks', role: 'Associate Head Coach', email: 'brad.franks@du.edu' }
        ]
    },
    {
        id: 'D1-Georgetown',
        name: 'Georgetown University',
        division: 'NCAA D1',
        conference: 'Big East',
        state: 'DC',
        city: 'Washington D.C.',
        cost: { outOfState: 78754, currency: 'USD' },
        academics: { avgGpa: 4.01, avgSatMath: 740, avgSatRead: 725, acceptanceRate: 0.18 },
        size: 7453,
        setting: 'Urban',
        coaches: [
            { name: 'Brian Wiese', role: 'Head Coach', email: 'gumenssoccer@georgetown.edu' },
            { name: 'Connor Klekota', role: 'Assistant Coach', email: 'ck954@georgetown.edu' }
        ]
    },
    {
        id: 'D1-Marshall',
        name: 'Marshall University',
        division: 'NCAA D1',
        conference: 'Sun Belt',
        state: 'WV',
        city: 'Huntington',
        cost: { outOfState: 33397, currency: 'USD' },
        academics: { avgGpa: 3.49, avgSatMath: 510, avgSatRead: 535, acceptanceRate: 0.89 },
        size: 9615,
        setting: 'Suburban',
        coaches: [
            { name: 'Chris Grassie', role: 'Head Coach', email: 'msoccer@marshall.edu' },
            { name: 'Josh Faga', role: 'Associate Head Coach', email: 'faga@marshall.edu' }
        ]
    },
    {
        id: 'D1-OregonState',
        name: 'Oregon State University',
        division: 'NCAA D1',
        conference: 'Pac-12', // WCC for Soccer now
        state: 'OR',
        city: 'Corvallis',
        cost: { outOfState: 48609, currency: 'USD' },
        academics: { avgGpa: 3.59, avgSatMath: 600, avgSatRead: 595, acceptanceRate: 0.80 },
        size: 25327,
        setting: 'College Town',
        coaches: [
            { name: 'Greg Dalby', role: 'Head Coach', email: 'mens.soccer@oregonstate.edu' },
            { name: 'Sergi Nus', role: 'Assistant Coach', email: 'sergi.nus@oregonstate.edu' }
        ]
    },
    {
        id: 'D1-Seattle',
        name: 'Seattle University',
        division: 'NCAA D1',
        conference: 'WAC',
        state: 'WA',
        city: 'Seattle',
        cost: { outOfState: 65970, currency: 'USD' },
        academics: { avgGpa: 3.62, avgSatMath: 615, avgSatRead: 615, acceptanceRate: 0.84 },
        size: 4657,
        setting: 'Urban',
        coaches: [
            { name: 'Nate Daligcon', role: 'Head Coach', email: 'daligcon@seattleu.edu' },
            { name: 'Rich Schreiner', role: 'Associate Head Coach', email: 'rschrein@seattleu.edu' }
        ]
    },
    {
        id: 'D1-Lipscomb',
        name: 'Lipscomb University',
        division: 'NCAA D1',
        conference: 'ASUN',
        state: 'TN',
        city: 'Nashville',
        cost: { outOfState: 54048, currency: 'USD' },
        academics: { avgGpa: 3.71, avgSatMath: 590, avgSatRead: 605, acceptanceRate: 0.64 },
        size: 2986,
        setting: 'Urban',
        coaches: [
            { name: 'Charles Morrow', role: 'Head Coach', email: 'charles.morrow@lipscomb.edu' },
            { name: 'Matt Horth', role: 'Assistant Coach', email: 'mdhorth@lipscomb.edu' }
        ]
    },
    {
        id: 'D1-FAU',
        name: 'Florida Atlantic University',
        division: 'NCAA D1',
        conference: 'AAC',
        state: 'FL',
        city: 'Boca Raton',
        cost: { outOfState: 37220, currency: 'USD' },
        academics: { avgGpa: 3.74, avgSatMath: 560, avgSatRead: 580, acceptanceRate: 0.73 },
        size: 25402,
        setting: 'Suburban',
        coaches: [
            { name: 'Joey Worthen', role: 'Head Coach', email: 'worthenj@fau.edu' },
            { name: 'Tom Harman', role: 'Associate Head Coach', email: 'harmant@fau.edu' }
        ]
    },
    {
        id: 'D1-PennState',
        name: 'Penn State University',
        division: 'NCAA D1',
        conference: 'Big Ten',
        state: 'PA',
        city: 'State College',
        cost: { outOfState: 50240, currency: 'USD' },
        academics: { avgGpa: 3.58, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.55 },
        size: 41359,
        setting: 'College Town',
        coaches: [
            { name: 'Jeff Cook', role: 'Head Coach', email: 'juc1651@psu.edu' },
            { name: 'Oscar Umar', role: 'Assistant Coach', email: 'agu5034@psu.edu' }
        ]
    },
    {
        id: 'D1-Hofstra',
        name: 'Hofstra University',
        division: 'NCAA D1',
        conference: 'CAA',
        state: 'NY',
        city: 'Hempstead',
        cost: { outOfState: 39863, currency: 'USD' }, 
        academics: { avgGpa: 3.67, avgSatMath: 610, avgSatRead: 625, acceptanceRate: 0.66 },
        size: 6899,
        setting: 'Suburban',
        coaches: [
            { name: 'Richard Nuttall', role: 'Head Coach', email: 'richard.m.nuttall@hofstra.edu' },
            { name: 'Stephen Roche', role: 'Associate Head Coach', email: 'stephen.roche@hofstra.edu' }
        ]
    },
    {
        id: 'D1-Yale',
        name: 'Yale University',
        division: 'NCAA D1',
        conference: 'Ivy League',
        state: 'CT',
        city: 'New Haven',
        cost: { outOfState: 79370, currency: 'USD' },
        academics: { avgGpa: 4.13, avgSatMath: 770, avgSatRead: 750, acceptanceRate: 0.07 },
        size: 5472,
        setting: 'Urban',
        coaches: [
            { name: 'Kylie Stannard', role: 'Head Coach', email: 'kylie.stannard@yale.edu' },
            { name: 'Brad Camp', role: 'Assistant Coach', email: 'brad.camp@yale.edu' }
        ]
    },
    {
        id: 'D1-HighPoint',
        name: 'High Point University',
        division: 'NCAA D1',
        conference: 'Big South',
        state: 'NC',
        city: 'High Point',
        cost: { outOfState: 57268, currency: 'USD' },
        academics: { avgGpa: 3.30, avgSatMath: 575, avgSatRead: 580, acceptanceRate: 0.73 },
        size: 3304,
        setting: 'Suburban',
        coaches: [
            { name: 'Zach Haines', role: 'Head Coach', email: 'zhaines@highpoint.edu' },
            { name: 'Josh Gillon', role: 'Assistant Coach', email: 'jgillon@highpoint.edu' }
        ]
    },
    {
        id: 'D1-SanDiego',
        name: 'University of San Diego',
        division: 'NCAA D1',
        conference: 'WCC',
        state: 'CA',
        city: 'San Diego',
        cost: { outOfState: 72033, currency: 'USD' },
        academics: { avgGpa: 3.95, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.56 },
        size: 5711,
        setting: 'Urban',
        coaches: [
            { name: 'Brian Quinn', role: 'Head Coach', email: 'brianq@sandiego.edu' },
            { name: 'Mike Nicholson', role: 'Associate Head Coach', email: 'michaelnicholson@sandiego.edu' }
        ]
    },

    // --- NCAA D2 ---
    {
        id: 'D2-CSULA',
        name: 'Cal State LA',
        division: 'NCAA D2',
        conference: 'CCAA',
        state: 'CA',
        city: 'Los Angeles',
        cost: { outOfState: 40956, currency: 'USD' },
        academics: { avgGpa: 3.24, avgSatMath: 480, avgSatRead: 485, acceptanceRate: 0.71 },
        size: 24074,
        setting: 'Urban',
        coaches: [
            { name: 'Michael Erush', role: 'Head Coach', email: 'merush@calstatela.edu' },
            { name: 'Dallas Jaussi', role: 'Associate Head Coach', email: 'jjaussi2@calstatela.edu' }
        ]
    },
    {
        id: 'D2-CSUP',
        name: 'Cal Poly Pomona',
        division: 'NCAA D2',
        conference: 'CCAA',
        state: 'CA',
        city: 'Pomona',
        cost: { outOfState: 40062, currency: 'USD' },
        academics: { avgGpa: 3.51, avgSatMath: 575, avgSatRead: 555, acceptanceRate: 0.60 },
        size: 23733,
        setting: 'Suburban',
        coaches: [
            { name: "Matt O'Sullivan", role: 'Head Coach', email: 'mjosullivan@cpp.edu' },
            { name: 'Jose Ortega', role: 'Assistant Coach', email: 'joseortega@cpp.edu' }
        ]
    },
    {
        id: 'D2-Mines',
        name: 'Colorado School of Mines',
        division: 'NCAA D2',
        conference: 'RMAC',
        state: 'CO',
        city: 'Golden',
        cost: { outOfState: 57899, currency: 'USD' },
        academics: { avgGpa: 3.78, avgSatMath: 695, avgSatRead: 660, acceptanceRate: 0.49 },
        size: 4610,
        setting: 'Suburban',
        coaches: [
            { name: 'Greg Mulholland', role: 'Head Coach', email: 'gmulholl@mines.edu' },
            { name: 'Drew Johnson', role: 'Assistant Coach', email: '' } 
        ]
    },
    {
        id: 'D2-Midwestern',
        name: 'Midwestern State University',
        division: 'NCAA D2',
        conference: 'Lone Star',
        state: 'TX',
        city: 'Wichita Falls',
        cost: { outOfState: 24286, currency: 'USD' },
        academics: { avgGpa: 3.44, avgSatMath: 495, avgSatRead: 510, acceptanceRate: 0.73 },
        size: 5319,
        setting: 'Suburban',
        coaches: [
            { name: 'Michael Meachum', role: 'Head Coach', email: 'michael.meachum@msutexas.edu' },
            { name: 'Patrick Fitzgerald', role: 'Assistant Coach', email: 'patrick.fitzgerald@msutexas.edu' }
        ]
    },
    {
        id: 'D2-FranklinPierce',
        name: 'Franklin Pierce University',
        division: 'NCAA D2',
        conference: 'NE10',
        state: 'NH',
        city: 'Rindge',
        cost: { outOfState: 58634, currency: 'USD' },
        academics: { avgGpa: 2.91, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.82 },
        size: 1763,
        setting: 'Rural',
        coaches: [
            { name: 'Travis Brent', role: 'Head Coach', email: 'brentT@franklinpierce.edu' },
            { name: 'Diego Thielen', role: 'Assistant Coach', email: 'thielend@franklinpierce.edu' }
        ]
    },
    {
        id: 'D2-Charleston',
        name: 'University of Charleston',
        division: 'NCAA D2',
        conference: 'MEC',
        state: 'WV',
        city: 'Charleston',
        cost: { outOfState: 47100, currency: 'USD' },
        academics: { avgGpa: 3.35, avgSatMath: 507, avgSatRead: 565, acceptanceRate: 0.65 },
        size: 1761,
        setting: 'Urban',
        coaches: [
            { name: 'Daniel Smee', role: 'Head Coach', email: 'danielsmee@ucwv.edu' },
            { name: 'Corbin Bowers', role: 'Assistant Coach', email: 'corbinbowers@ucwv.edu' }
        ]
    },
    {
        id: 'D2-Nova',
        name: 'Nova Southeastern University',
        division: 'NCAA D2',
        conference: 'SSC',
        state: 'FL',
        city: 'Fort Lauderdale',
        cost: { outOfState: 54912, currency: 'USD' },
        academics: { avgGpa: 4.00, avgSatMath: 555, avgSatRead: 580, acceptanceRate: 0.75 },
        size: 4295,
        setting: 'Suburban',
        coaches: [
            { name: 'Matt McArthur', role: 'Head Coach', email: 'mmcarthu@nova.edu' },
            { name: 'Manuel Perez', role: 'Assistant Coach', email: 'mperezba@nova.edu' }
        ]
    },
    {
        id: 'D2-Wingate',
        name: 'Wingate University',
        division: 'NCAA D2',
        conference: 'SAC',
        state: 'NC',
        city: 'Wingate',
        cost: { outOfState: 53606, currency: 'USD' },
        academics: { avgGpa: 3.43, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.72 },
        size: 2084,
        setting: 'Rural',
        coaches: [
            { name: 'Gary Hamill', role: 'Head Coach', email: 'hamill@wingate.edu' },
            { name: 'Harry Crosbee', role: 'Assistant Coach', email: 'h.crosbee@wingate.edu' }
        ]
    },
    {
        id: 'D2-UIndy',
        name: 'University of Indianapolis',
        division: 'NCAA D2',
        conference: 'GLVC',
        state: 'IN',
        city: 'Indianapolis',
        cost: { outOfState: 47752, currency: 'USD' },
        academics: { avgGpa: 3.50, avgSatMath: 530, avgSatRead: 535, acceptanceRate: 0.76 },
        size: 4346,
        setting: 'Urban',
        coaches: [
            { name: 'Gabe Hall', role: 'Head Coach', email: 'hallgm@uindy.edu' },
            { name: 'Hayden Howard', role: 'Assistant Coach', email: 'howardh@uindy.edu' }
        ]
    },
    {
        id: 'D2-WestFlorida',
        name: 'University of West Florida',
        division: 'NCAA D2',
        conference: 'GSC',
        state: 'FL',
        city: 'Pensacola',
        cost: { outOfState: 34409, currency: 'USD' },
        academics: { avgGpa: 3.58, avgSatMath: 560, avgSatRead: 585, acceptanceRate: 0.57 },
        size: 10078,
        setting: 'Suburban',
        coaches: [
            { name: 'Bill Elliott', role: 'Head Coach', email: 'belliot@uwf.edu' },
            { name: 'Felipe Lawall', role: 'Assistant Coach', email: 'flawall@uwf.edu' }
        ]
    },
    {
        id: 'D2-Rollins',
        name: 'Rollins College',
        division: 'NCAA D2',
        conference: 'SSC',
        state: 'FL',
        city: 'Winter Park',
        cost: { outOfState: 72556, currency: 'USD' },
        academics: { avgGpa: 3.30, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.58 },
        size: 2642,
        setting: 'Suburban',
        coaches: [
            { name: 'Keith Buckley', role: 'Head Coach', email: 'kbuckley@rollins.edu' },
            { name: 'Luke Boden', role: 'Associate Head Coach', email: 'lboden@rollins.edu' }
        ]
    },
    {
        id: 'D2-Tampa',
        name: 'University of Tampa',
        division: 'NCAA D2',
        conference: 'SSC',
        state: 'FL',
        city: 'Tampa',
        cost: { outOfState: 48040, currency: 'USD' },
        academics: { avgGpa: 3.40, avgSatMath: 575, avgSatRead: 585, acceptanceRate: 0.60 },
        size: 7379,
        setting: 'Urban',
        coaches: [
            { name: 'Adrian Bush', role: 'Head Coach', email: 'abush@ut.edu' },
            { name: 'Maurice Loregnard', role: 'Associate Head Coach', email: 'mloregnard@ut.edu' }
        ]
    },
    {
        id: 'D2-Lander',
        name: 'Lander University',
        division: 'NCAA D2',
        conference: 'PBC',
        state: 'SC',
        city: 'Greenwood',
        cost: { outOfState: 35840, currency: 'USD' },
        academics: { avgGpa: 3.66, avgSatMath: 495, avgSatRead: 520, acceptanceRate: 0.54 },
        size: 2734,
        setting: 'Rural',
        coaches: [
            { name: 'Dale Parker', role: 'Head Coach', email: 'dparker@lander.edu' },
            { name: 'Trey Morris', role: 'Assistant Coach', email: 'lmorris@lander.edu' }
        ]
    },
    {
        id: 'D2-Barry',
        name: 'Barry University',
        division: 'NCAA D2',
        conference: 'SSC',
        state: 'FL',
        city: 'Miami Shores',
        cost: { outOfState: 48574, currency: 'USD' },
        academics: { avgGpa: 3.05, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.60 },
        size: 3541,
        setting: 'Suburban',
        coaches: [
            { name: 'Petsa Ivanovic', role: 'Head Coach', email: 'pivanovic@barry.edu' },
            { name: 'Ivan Barriga', role: 'Associate Head Coach', email: 'ibarriga@barry.edu' }
        ]
    },
    {
        id: 'D2-Maryville',
        name: 'Maryville University',
        division: 'NCAA D2',
        conference: 'GLVC',
        state: 'MO',
        city: 'St. Louis',
        cost: { outOfState: 52348, currency: 'USD' },
        academics: { avgGpa: 3.62, avgSatMath: 510, avgSatRead: 510, acceptanceRate: 0.61 },
        size: 2967,
        setting: 'Suburban',
        coaches: [
            { name: 'Adam Hall', role: 'Head Coach', email: 'ahall26@maryville.edu' },
            { name: 'Roosevelt Peters', role: 'Assistant Coach', email: 'rpeters2@maryville.edu' }
        ]
    },
    {
        id: 'D2-SNHU',
        name: 'Southern New Hampshire University',
        division: 'NCAA D2',
        conference: 'NE10',
        state: 'NH',
        city: 'Hooksett',
        cost: { outOfState: 30774, currency: 'USD' },
        academics: { avgGpa: 3.06, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.91 },
        size: 54150, // Massive due to online
        setting: 'Suburban',
        coaches: [
            { name: 'Josh Taylor', role: 'Head Coach', email: 'joshua.taylor@snhu.edu' },
            { name: 'Phil Tuttle', role: 'Assistant Coach', email: 'p.tuttle1@snhu.edu' }
        ]
    },
    {
        id: 'D2-Gannon',
        name: 'Gannon University',
        division: 'NCAA D2',
        conference: 'PSAC',
        state: 'PA',
        city: 'Erie',
        cost: { outOfState: 52561, currency: 'USD' },
        academics: { avgGpa: 3.51, avgSatMath: 545, avgSatRead: 555, acceptanceRate: 0.74 },
        size: 3098,
        setting: 'Urban',
        coaches: [
            { name: 'Billy Colton', role: 'Head Coach', email: 'colton002@gannon.edu' },
            { name: 'Micky Blythe', role: 'Assistant Coach', email: 'blythe003@gannon.edu' }
        ]
    },
    {
        id: 'D2-Lynn',
        name: 'Lynn University',
        division: 'NCAA D2',
        conference: 'SSC',
        state: 'FL',
        city: 'Boca Raton',
        cost: { outOfState: 58263, currency: 'USD' },
        academics: { avgGpa: 3.03, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.76 },
        size: 2095,
        setting: 'Suburban',
        coaches: [
            { name: 'John Rootes', role: 'Head Coach', email: 'jrootes@lynn.edu' },
            { name: 'Anthony Desperito', role: 'Assistant Coach', email: 'adesperito@lynn.edu' }
        ]
    },
    
    // --- NCAA D3 ---
    {
        id: 'D3-Amherst',
        name: 'Amherst College',
        division: 'NCAA D3',
        conference: 'NESCAC',
        state: 'MA',
        city: 'Amherst',
        cost: { outOfState: 79600, currency: 'USD' },
        academics: { avgGpa: 4.07, avgSatMath: 750, avgSatRead: 740, acceptanceRate: 0.12 },
        size: 1849,
        setting: 'Rural',
        coaches: [
            { name: 'Justin Serpone', role: 'Head Coach', email: 'jserpone@amherst.edu' },
            { name: 'Alex Ortega', role: 'Assistant Coach', email: 'aortega@amherst.edu' }
        ]
    },
    {
        id: 'D3-Messiah',
        name: 'Messiah University',
        division: 'NCAA D3',
        conference: 'MAC Commonwealth',
        state: 'PA',
        city: 'Mechanicsburg',
        cost: { outOfState: 51670, currency: 'USD' },
        academics: { avgGpa: 3.77, avgSatMath: 600, avgSatRead: 605, acceptanceRate: 0.77 },
        size: 2788,
        setting: 'Suburban',
        coaches: [
            { name: 'Brad McCarty', role: 'Head Coach', email: 'bmccarty@messiah.edu' },
            { name: 'Aaron Faro', role: 'Associate Head Coach', email: 'afaro@messiah.edu' }
        ]
    },
    {
        id: 'D3-Tufts',
        name: 'Tufts University',
        division: 'NCAA D3',
        conference: 'NESCAC',
        state: 'MA',
        city: 'Medford',
        cost: { outOfState: 47445, currency: 'USD' }, // Tuition only shown, usually total cost is higher, sticking to provided data
        academics: { avgGpa: 4.05, avgSatMath: 740, avgSatRead: 715, acceptanceRate: 0.17 },
        size: 5508,
        setting: 'Suburban',
        coaches: [
            { name: 'Kyle Dezotell', role: 'Head Coach', email: 'kyle.dezotell@tufts.edu' },
            { name: 'Cristian Wood-Suvak', role: 'Assistant Coach', email: 'cwoods03@tufts.edu' }
        ]
    },
    {
        id: 'D3-UChicago',
        name: 'University of Chicago',
        division: 'NCAA D3',
        conference: 'UAA',
        state: 'IL',
        city: 'Chicago',
        cost: { outOfState: 68891, currency: 'USD' },
        academics: { avgGpa: 4.15, avgSatMath: 785, avgSatRead: 750, acceptanceRate: 0.08 },
        size: 6001,
        setting: 'Urban',
        coaches: [
            { name: 'Phillip Kroft', role: 'Head Coach', email: 'pkroft@uchicago.edu' },
            { name: 'Scott Heinen', role: 'Assistant Coach', email: 'menssoccer@uchicago.edu' }
        ]
    },
    {
        id: 'D3-CMS',
        name: 'Claremont-Mudd-Scripps',
        division: 'NCAA D3',
        conference: 'SCIAC',
        state: 'CA',
        city: 'Claremont',
        cost: { outOfState: 79539, currency: 'USD' },
        academics: { avgGpa: 4.05, avgSatMath: 785, avgSatRead: 745, acceptanceRate: 0.13 },
        size: 1347,
        setting: 'Suburban',
        coaches: [
            { name: 'Edward Cartee', role: 'Head Coach', email: 'edward.cartee@cms.claremont.edu' },
            { name: 'Parker Roberson', role: 'Assistant Coach', email: 'parker.roberson@cms.claremont.edu' }
        ]
    },
    {
        id: 'D3-ConnCollege',
        name: 'Connecticut College',
        division: 'NCAA D3',
        conference: 'NESCAC',
        state: 'CT',
        city: 'New London',
        cost: { outOfState: 77315, currency: 'USD' },
        academics: { avgGpa: 3.82, avgSatMath: 695, avgSatRead: 685, acceptanceRate: 0.32 },
        size: 1865,
        setting: 'Suburban',
        coaches: [
            { name: 'Reuben Burk', role: 'Head Coach', email: 'rburk@conncoll.edu' },
            { name: 'Andrew Storton', role: 'Associate Head Coach', email: 'astorton@conncoll.edu' }
        ]
    },
    {
        id: 'D3-Emory',
        name: 'Emory University',
        division: 'NCAA D3',
        conference: 'UAA',
        state: 'GA',
        city: 'Atlanta',
        cost: { outOfState: 72884, currency: 'USD' },
        academics: { avgGpa: 3.72, avgSatMath: 745, avgSatRead: 710, acceptanceRate: 0.20 },
        size: 6861,
        setting: 'Urban',
        coaches: [
            { name: 'Cory Greiner', role: 'Head Coach', email: 'cgreine@emory.edu' },
            { name: 'Clayton Schmitt', role: 'Associate Head Coach', email: 'ceschmi@emory.edu' }
        ]
    },
    {
        id: 'D3-FandM',
        name: 'Franklin & Marshall College',
        division: 'NCAA D3',
        conference: 'Centennial',
        state: 'PA',
        city: 'Lancaster',
        cost: { outOfState: 77982, currency: 'USD' },
        academics: { avgGpa: 3.81, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.33 },
        size: 2255,
        setting: 'Urban',
        coaches: [
            { name: 'Dan Wagner', role: 'Head Coach', email: 'dan.wagner@fandm.edu' },
            { name: 'Donnie Spangler', role: 'Assistant Coach', email: 'donald.spangler@fandm.edu' }
        ]
    },
    {
        id: 'D3-JHU',
        name: 'Johns Hopkins University',
        division: 'NCAA D3',
        conference: 'Centennial',
        state: 'MD',
        city: 'Baltimore',
        cost: { outOfState: 67667, currency: 'USD' },
        academics: { avgGpa: 3.92, avgSatMath: 775, avgSatRead: 740, acceptanceRate: 0.11 },
        size: 6042,
        setting: 'Urban',
        coaches: [
            { name: 'Craig Appleby', role: 'Head Coach', email: 'cappleby@jhu.edu' },
            { name: 'William Vanzela', role: 'Associate Head Coach', email: 'hopkinsmenssoccer@jhu.edu' }
        ]
    },
    {
        id: 'D3-Kenyon',
        name: 'Kenyon College',
        division: 'NCAA D3',
        conference: 'NCAC',
        state: 'OH',
        city: 'Gambier',
        cost: { outOfState: 71480, currency: 'USD' },
        academics: { avgGpa: 3.90, avgSatMath: 675, avgSatRead: 695, acceptanceRate: 0.32 },
        size: 1708,
        setting: 'Rural',
        coaches: [
            { name: 'Travis Wall', role: 'Head Coach', email: 'wall2@kenyon.edu' },
            { name: 'Billy Castro', role: 'Assistant Coach', email: 'castro2@kenyon.edu' }
        ]
    },
    {
        id: 'D3-Middlebury',
        name: 'Middlebury College',
        division: 'NCAA D3',
        conference: 'NESCAC',
        state: 'VT',
        city: 'Middlebury',
        cost: { outOfState: 76946, currency: 'USD' },
        academics: { avgGpa: 3.95, avgSatMath: 720, avgSatRead: 710, acceptanceRate: 0.22 },
        size: 2523,
        setting: 'Rural',
        coaches: [
            { name: 'Alex Elias', role: 'Head Coach', email: 'aelias@middlebury.edu' },
            { name: 'Leland Gazo', role: 'Assistant Coach', email: 'lagazo@middlebury.edu' }
        ]
    },
    {
        id: 'D3-Montclair',
        name: 'Montclair State University',
        division: 'NCAA D3',
        conference: 'NJAC',
        state: 'NJ',
        city: 'Montclair',
        cost: { outOfState: 52710, currency: 'USD' },
        academics: { avgGpa: 3.20, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.79 },
        size: 16810,
        setting: 'Suburban',
        coaches: [
            { name: 'Todd Tumelty', role: 'Head Coach', email: 'tumeltyto@montclair.edu' },
            { name: 'Joe Cullen', role: 'Associate Head Coach', email: 'cullenj@montclair.edu' }
        ]
    },
    {
        id: 'D3-NYU',
        name: 'New York University',
        division: 'NCAA D3',
        conference: 'UAA',
        state: 'NY',
        city: 'New York City',
        cost: { outOfState: 77632, currency: 'USD' },
        academics: { avgGpa: 3.70, avgSatMath: 750, avgSatRead: 705, acceptanceRate: 0.22 },
        size: 26135,
        setting: 'Urban',
        coaches: [
            { name: 'Kim Wyant', role: 'Head Coach', email: 'kaw12@nyu.edu' },
            { name: 'Joseph Ruesgen', role: 'Assistant Coach', email: 'jar30@nyu.edu' }
        ]
    },
    {
        id: 'D3-NorthPark',
        name: 'North Park University',
        division: 'NCAA D3',
        conference: 'CCIW',
        state: 'IL',
        city: 'Chicago',
        cost: { outOfState: 45610, currency: 'USD' },
        academics: { avgGpa: 3.14, avgSatMath: 520, avgSatRead: 510, acceptanceRate: 0.42 },
        size: 2123,
        setting: 'Urban',
        coaches: [
            { name: 'Kris Grahn', role: 'Head Coach', email: 'kgrahn@northpark.edu' },
            { name: 'Karsten Hahn', role: 'Assistant Coach', email: 'krhahn@northpark.edu' }
        ]
    },
    {
        id: 'D3-OWU',
        name: 'Ohio Wesleyan University',
        division: 'NCAA D3',
        conference: 'NCAC',
        state: 'OH',
        city: 'Delaware',
        cost: { outOfState: 63276, currency: 'USD' },
        academics: { avgGpa: 3.42, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.63 },
        size: 1638,
        setting: 'Suburban',
        coaches: [
            { name: 'Matt Weiss', role: 'Head Coach', email: 'mdweiss@owu.edu' },
            { name: 'Hector Gomez', role: 'Assistant Coach', email: 'hdgomez@owu.edu' }
        ]
    },
    {
        id: 'D3-Rochester',
        name: 'University of Rochester',
        division: 'NCAA D3',
        conference: 'UAA',
        state: 'NY',
        city: 'Rochester',
        cost: { outOfState: 36326, currency: 'USD' },
        academics: { avgGpa: 3.80, avgSatMath: 470, avgSatRead: 480, acceptanceRate: 0.99 },
        size: 6386,
        setting: 'Suburban',
        coaches: [
            { name: 'Ben Cross', role: 'Co-Head Coach', email: 'bc006j@sports.rochester.edu' },
            { name: 'Andrew Crawford', role: 'Assistant Coach', email: 'acrawf10@sports.rochester.edu' }
        ]
    },
    {
        id: 'D3-StLawrence',
        name: 'St. Lawrence University',
        division: 'NCAA D3',
        conference: 'Liberty League',
        state: 'NY',
        city: 'Canton',
        cost: { outOfState: 75550, currency: 'USD' },
        academics: { avgGpa: 3.56, avgSatMath: 635, avgSatRead: 635, acceptanceRate: 0.42 },
        size: 2377,
        setting: 'Rural',
        coaches: [
            { name: 'Mike Toshack', role: 'Head Coach', email: 'mtoshack@stlawu.edu' },
            { name: 'Willi Steinrotter', role: 'Assistant Coach', email: 'wsteinrotter@stlawu.edu' }
        ]
    },
    {
        id: 'D3-Stevens',
        name: 'Stevens Institute of Technology',
        division: 'NCAA D3',
        conference: 'MAC Freedom',
        state: 'NJ',
        city: 'Hoboken',
        cost: { outOfState: 74432, currency: 'USD' },
        academics: { avgGpa: 3.80, avgSatMath: 725, avgSatRead: 675, acceptanceRate: 0.52 },
        size: 3115,
        setting: 'Urban',
        coaches: [
            { name: 'Dale Jordan', role: 'Head Coach', email: 'djordan@stevens.edu' },
            { name: 'Duncan Swanwick', role: 'Assistant Coach', email: 'dswanwic@stevens.edu' }
        ]
    },
    {
        id: 'D3-TrinityTX',
        name: 'Trinity University - Texas',
        division: 'NCAA D3',
        conference: 'SCAC',
        state: 'TX',
        city: 'San Antonio',
        cost: { outOfState: 47445, currency: 'USD' },
        academics: { avgGpa: 3.56, avgSatMath: 665, avgSatRead: 670, acceptanceRate: 0.36 },
        size: 2298,
        setting: 'Urban',
        coaches: [
            { name: 'Paul McGinlay', role: 'Head Coach', email: 'pmcginla@trinity.edu' },
            { name: 'Jozsef Terenyi', role: 'Assistant Coach', email: 'jterenyi@trinity.edu' }
        ]
    },
    {
        id: 'D3-WandL',
        name: 'Washington and Lee University',
        division: 'NCAA D3',
        conference: 'ODAC',
        state: 'VA',
        city: 'Lexington',
        cost: { outOfState: 27987, currency: 'USD' },
        academics: { avgGpa: 3.96, avgSatMath: 720, avgSatRead: 705, acceptanceRate: 0.24 },
        size: 1830,
        setting: 'Rural',
        coaches: [
            { name: 'Lumumba Shabazz', role: 'Head Coach', email: 'lshabazz@wlu.edu' },
            { name: 'Josh Gildea', role: 'Assistant Coach', email: 'jgildea@wlu.edu' }
        ]
    },
    {
        id: 'D3-WashU',
        name: 'Washington University in St. Louis',
        division: 'NCAA D3',
        conference: 'UAA',
        state: 'MO',
        city: 'St. Louis',
        cost: { outOfState: 27987, currency: 'USD' },
        academics: { avgGpa: 4.11, avgSatMath: 780, avgSatRead: 740, acceptanceRate: 0.16 },
        size: 7555,
        setting: 'Urban',
        coaches: [
            { name: 'Andrew Bordelon', role: 'Head Coach', email: 'bordelon@wustl.edu' },
            { name: 'Jack Mathis', role: 'Assistant Coach', email: 'jack.m@wustl.edu' }
        ]
    },
    {
        id: 'D3-Williams',
        name: 'Williams College',
        division: 'NCAA D3',
        conference: 'NESCAC',
        state: 'MA',
        city: 'Williamstown',
        cost: { outOfState: 39892, currency: 'USD' },
        academics: { avgGpa: 4.04, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.15 },
        size: 2093,
        setting: 'Rural',
        coaches: [
            { name: 'Steffen Siebert', role: 'Head Coach', email: 'ss40@williams.edu' },
            { name: 'Bill Schmid', role: 'Assistant Coach', email: 'bs30@williams.edu' }
        ]
    },
    {
        id: 'D3-CNU',
        name: 'Christopher Newport University',
        division: 'NCAA D3',
        conference: 'C2C',
        state: 'VA',
        city: 'Newport News',
        cost: { outOfState: 55128, currency: 'USD' },
        academics: { avgGpa: 3.79, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.73 },
        size: 4930,
        setting: 'Suburban',
        coaches: [
            { name: 'Justin Chezem', role: 'Head Coach', email: 'justin.chezem@cnu.edu' },
            { name: 'Shawn Trueblood', role: 'Assistant Coach', email: 'shawn.trueblood@cnu.edu' }
        ]
    },

    // --- NJCAA / JuCo ---
    {
        id: 'NJCAA-ArizonaWestern',
        name: 'Arizona Western College',
        division: 'NJCAA',
        conference: 'ACCAC',
        state: 'AZ',
        city: 'Yuma',
        cost: { outOfState: 23552, currency: 'USD' },
        academics: { avgGpa: 2.50, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 1.00 },
        size: 7569,
        setting: 'Rural',
        coaches: [
            { name: 'Kenny Dale', role: 'Head Coach', email: 'kenny.dale@azwestern.edu' },
            { name: 'Admir Balicevac', role: 'Assistant Coach', email: 'admir.balicevac@azwestern.edu' }
        ]
    },
    {
        id: 'NJCAA-Tyler',
        name: 'Tyler Junior College',
        division: 'NJCAA',
        conference: 'Region 14',
        state: 'TX',
        city: 'Tyler',
        cost: { outOfState: 20666, currency: 'USD' },
        academics: { avgGpa: 2.50, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 1.00 },
        size: 11493,
        setting: 'Urban',
        coaches: [
            { name: 'Steve Clements', role: 'Head Coach', email: 'scle@tjc.edu' },
            { name: 'Shaun Stocker', role: 'Assistant Coach', email: 'ShaunStocker@tjc.edu' }
        ]
    },
    {
        id: 'NJCAA-IowaWestern',
        name: 'Iowa Western Community College',
        division: 'NJCAA',
        conference: 'ICCAC',
        state: 'IA',
        city: 'Council Bluffs',
        cost: { outOfState: 20564, currency: 'USD' },
        academics: { avgGpa: 2.50, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 1.00 },
        size: 6081,
        setting: 'Suburban',
        coaches: [
            { name: 'Mike Brown', role: 'Head Coach', email: 'mbrown@iwcc.edu' },
            { name: 'Cesar Herrera', role: 'Associate Head Coach', email: 'cherrera@iwcc.edu' }
        ]
    },
    {
        id: 'NJCAA-Monroe',
        name: 'Monroe College (Bronx)',
        division: 'NJCAA',
        conference: 'Region 15',
        state: 'NY',
        city: 'New York City',
        cost: { outOfState: 33536, currency: 'USD' },
        academics: { avgGpa: 2.50, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 1.00 },
        size: 5888,
        setting: 'Urban',
        coaches: [
            { name: 'Jose Hernandez', role: 'Head Coach', email: 'johernandez@monroecollege.edu' },
            { name: 'Stiven Valencia', role: 'Assistant Coach', email: '' }
        ]
    },
    {
        id: 'NJCAA-EasternFlorida',
        name: 'Eastern Florida State College',
        division: 'NJCAA',
        conference: 'FCSAA',
        state: 'FL',
        city: 'Melbourne',
        cost: { outOfState: 20000, currency: 'USD' }, // Estimate
        academics: { avgGpa: 2.50, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 1.00 },
        size: 15825,
        setting: 'Suburban',
        coaches: [
            { name: 'Adam Butler', role: 'Head Coach', email: 'butlera@easternflorida.edu' },
            { name: 'Adrian Moreno', role: 'Assistant Coach', email: 'morenoa@easternflorida.edu' }
        ]
    },
    {
        id: 'NJCAA-SaltLake',
        name: 'Salt Lake Community College',
        division: 'NJCAA',
        conference: 'SWAC',
        state: 'UT',
        city: 'Salt Lake City',
        cost: { outOfState: 26978, currency: 'USD' },
        academics: { avgGpa: 2.50, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 1.00 },
        size: 29901,
        setting: 'Urban',
        coaches: [
            { name: 'Mark Davis', role: 'Head Coach', email: 'mark.davis@slcc.edu' },
            { name: 'Trentin Atkin', role: 'Assistant Coach', email: 'tatkin7@slcc.edu' }
        ]
    },
    {
        id: 'NWAC-Peninsula',
        name: 'Peninsula College',
        division: 'NJCAA', // NWAC fits under JuCo Umbrella for logic
        conference: 'NWAC',
        state: 'WA',
        city: 'Port Angeles',
        cost: { outOfState: 4671, currency: 'USD' },
        academics: { avgGpa: 2.50, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 1.00 },
        size: 2173,
        setting: 'Rural',
        coaches: [
            { name: 'Jake Hughes', role: 'Head Coach', email: 'jahughes@pencol.edu' },
            { name: 'Andrew Cooper', role: 'Assistant Coach', email: 'acooper@pencol.edu' }
        ]
    },
    {
        id: 'CCCAA-MtSanAntonio',
        name: 'Mt. San Antonio College',
        division: 'NJCAA', // CCCAA fits under JuCo Umbrella
        conference: 'South Coast',
        state: 'CA',
        city: 'Walnut',
        cost: { outOfState: 10590, currency: 'USD' },
        academics: { avgGpa: 2.50, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 1.00 },
        size: 29446,
        setting: 'Suburban',
        coaches: [
            { name: 'Juan Sanchez', role: 'Head Coach', email: 'jsanchez@mtsac.edu' },
            { name: 'Mauricio Barrett', role: 'Assistant Coach', email: 'mbarrettjr@mtsac.edu' }
        ]
    },
    {
        id: 'CCCAA-Cerritos',
        name: 'Cerritos College',
        division: 'NJCAA',
        conference: 'South Coast',
        state: 'CA',
        city: 'Norwalk',
        cost: { outOfState: 10026, currency: 'USD' },
        academics: { avgGpa: 2.50, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 1.00 },
        size: 20979,
        setting: 'Urban',
        coaches: [
            { name: 'Benny Artiaga', role: 'Head Coach', email: 'bartiaga@cerritos.edu' },
            { name: 'Chris Lekavich', role: 'Assistant Coach', email: '' }
        ]
    },
    {
        id: 'NJCAA-Cowley',
        name: 'Cowley College',
        division: 'NJCAA',
        conference: 'KJCCC',
        state: 'KS',
        city: 'Arkansas City',
        cost: { outOfState: 17190, currency: 'USD' },
        academics: { avgGpa: 2.50, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 1.00 },
        size: 2939,
        setting: 'Rural',
        coaches: [
            { name: 'Marcos Vinicius Longo', role: 'Head Coach', email: 'marcos.ribeiro@cowley.edu' },
            { name: 'Chevi Plaza', role: 'Assistant Coach', email: 'eusebio.plaza@cowley.edu' }
        ]
    },

    // --- NAIA ---
    {
        id: 'NAIA-Keiser',
        name: 'Keiser University',
        division: 'NAIA',
        conference: 'The Sun',
        state: 'FL',
        city: 'Fort Lauderdale',
        cost: { outOfState: 36184, currency: 'USD' },
        academics: { avgGpa: 3.15, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.98 },
        size: 18172,
        setting: 'Urban',
        coaches: [
            { name: 'Gavin Oldham', role: 'Head Coach', email: 'goldham@keiseruniversity.edu' },
            { name: 'Sam McNutt', role: 'Assistant Coach', email: 'smcnutt@keiseruniversity.edu' }
        ]
    },
    {
        id: 'NAIA-CentralMethodist',
        name: 'Central Methodist University',
        division: 'NAIA',
        conference: 'Heart of America',
        state: 'MO',
        city: 'Fayette',
        cost: { outOfState: 41822, currency: 'USD' },
        academics: { avgGpa: 3.50, avgSatMath: 505, avgSatRead: 505, acceptanceRate: 0.95 },
        size: 1094,
        setting: 'Rural',
        coaches: [
            { name: 'Adam Galla', role: 'Head Coach', email: 'agalla@centralmethodist.edu' },
            { name: 'Ignacio Milla', role: 'Assistant Coach', email: 'imilla@centralmethodist.edu' }
        ]
    },
    {
        id: 'NAIA-OKWesleyan',
        name: 'Oklahoma Wesleyan University',
        division: 'NAIA',
        conference: 'KCAC',
        state: 'OK',
        city: 'Bartlesville',
        cost: { outOfState: 42360, currency: 'USD' },
        academics: { avgGpa: 3.38, avgSatMath: 520, avgSatRead: 515, acceptanceRate: 0.78 },
        size: 1192,
        setting: 'Suburban',
        coaches: [
            { name: 'Jamie Peterson', role: 'Head Coach', email: 'jpeterson@okwu.edu' },
            { name: 'Cedric Muteshi', role: 'Assistant Coach', email: 'cmuteshi@okwu.edu' }
        ]
    },
    {
        id: 'NAIA-WilliamCarey',
        name: 'William Carey University',
        division: 'NAIA',
        conference: 'SSAC',
        state: 'MS',
        city: 'Hattiesburg',
        cost: { outOfState: 24807, currency: 'USD' },
        academics: { avgGpa: 3.33, avgSatMath: 600, avgSatRead: 590, acceptanceRate: 0.58 },
        size: 2808,
        setting: 'Suburban',
        coaches: [
            { name: 'Barry Farrell', role: 'Head Coach', email: 'bfarrell@wmcarey.edu' },
            { name: 'Tom Dos Anjos', role: 'Assistant Coach', email: 'tanjos@wmcarey.edu' }
        ]
    },
    {
        id: 'NAIA-LindseyWilson',
        name: 'Lindsey Wilson College',
        division: 'NAIA',
        conference: 'Mid-South',
        state: 'KY',
        city: 'Columbia',
        cost: { outOfState: 41456, currency: 'USD' },
        academics: { avgGpa: 3.33, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.76 },
        size: 2143,
        setting: 'Rural',
        coaches: [
            { name: 'Sicelo Buthelezi', role: 'Head Coach', email: 'buthelezis@lindsey.edu' },
            { name: 'Thiago Ferreira', role: 'Graduate Assistant', email: '' }
        ]
    },
    {
        id: 'NAIA-UNOH',
        name: 'University of Northwestern Ohio',
        division: 'NAIA',
        conference: 'WHAC',
        state: 'OH',
        city: 'Lima',
        cost: { outOfState: 24150, currency: 'USD' },
        academics: { avgGpa: 3.15, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 1.00 },
        size: 3709,
        setting: 'Suburban',
        coaches: [
            { name: 'Tyler Brock', role: 'Head Coach', email: 'tbrock@unoh.edu' },
            { name: 'Mark McMillan', role: 'Assistant Head Coach', email: 'mamcmillan@unoh.edu' }
        ]
    },
    {
        id: 'NAIA-GeorgiaGwinnett',
        name: 'Georgia Gwinnett College',
        division: 'NAIA',
        conference: 'CAC',
        state: 'GA',
        city: 'Lawrenceville',
        cost: { outOfState: 33404, currency: 'USD' },
        academics: { avgGpa: 2.86, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.94 },
        size: 12052,
        setting: 'Suburban',
        coaches: [
            { name: 'Steve DeCou', role: 'Head Coach', email: 'sdecou@ggc.edu' },
            { name: 'Tom Bentham', role: 'Assistant Coach', email: '' }
        ]
    },
    {
        id: 'NAIA-BethelIN',
        name: 'Bethel University (IN)',
        division: 'NAIA',
        conference: 'Crossroads',
        state: 'IN',
        city: 'Mishawaka',
        cost: { outOfState: 43286, currency: 'USD' },
        academics: { avgGpa: 3.40, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.94 },
        size: 1388,
        setting: 'Suburban',
        coaches: [
            { name: 'Thiago Pinto', role: 'Head Coach', email: 'Thiago.Pinto@BethelUniversity.edu' },
            { name: 'Raymundo Gonzalez', role: 'Associate Head Coach', email: 'raymundo.gonzalez@betheluniversity.edu' }
        ]
    },
    {
        id: 'NAIA-IndianaWesleyan',
        name: 'Indiana Wesleyan University',
        division: 'NAIA',
        conference: 'Crossroads',
        state: 'IN',
        city: 'Marion',
        cost: { outOfState: 40670, currency: 'USD' },
        academics: { avgGpa: 3.61, avgSatMath: 555, avgSatRead: 560, acceptanceRate: 0.91 },
        size: 2782,
        setting: 'Suburban',
        coaches: [
            { name: 'Matt Reeb', role: 'Head Coach', email: 'matt.reeb@indwes.edu' },
            { name: 'Tim Reeb', role: 'Assistant Coach', email: '' }
        ]
    },
    {
        id: 'NAIA-SpringArbor',
        name: 'Spring Arbor University',
        division: 'NAIA',
        conference: 'Crossroads',
        state: 'MI',
        city: 'Spring Arbor',
        cost: { outOfState: 43508, currency: 'USD' },
        academics: { avgGpa: 3.46, avgSatMath: 540, avgSatRead: 545, acceptanceRate: 0.63 },
        size: 2203,
        setting: 'Rural',
        coaches: [
            { name: 'Marco Bernardini', role: 'Head Coach', email: 'marco.bernardini@arbor.edu' },
            { name: 'Cole Russell', role: 'Assistant Coach', email: 'cole.russell@arbor.edu' }
        ]
    },
    {
        id: 'NAIA-ColumbiaMO',
        name: 'Columbia College (MO)',
        division: 'NAIA',
        conference: 'AMC',
        state: 'MO',
        city: 'Columbia',
        cost: { outOfState: 38634, currency: 'USD' },
        academics: { avgGpa: 3.56, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.48 },
        size: 936,
        setting: 'Urban',
        coaches: [
            { name: 'Nathan Mason', role: 'Head Coach', email: 'ntmason@ccis.edu' },
            { name: 'Kevin Roderique', role: 'Assistant Coach', email: 'klroderique@ccis.edu' }
        ]
    },
    {
        id: 'NAIA-StThomasFL',
        name: 'St. Thomas University (FL)',
        division: 'NAIA',
        conference: 'The Sun',
        state: 'FL',
        city: 'Miami Gardens',
        cost: { outOfState: 50676, currency: 'USD' },
        academics: { avgGpa: 3.60, avgSatMath: 490, avgSatRead: 515, acceptanceRate: 0.58 },
        size: 6048,
        setting: 'Urban',
        coaches: [
            { name: 'Feliks Mats', role: 'Head Coach', email: 'fmats@stu.edu' },
            { name: 'Santiago De Winne', role: 'Assistant Coach', email: '' }
        ]
    },
    {
        id: 'NAIA-ArizonaChristian',
        name: 'Arizona Christian University',
        division: 'NAIA',
        conference: 'GSAC',
        state: 'AZ',
        city: 'Phoenix',
        cost: { outOfState: 46721, currency: 'USD' },
        academics: { avgGpa: 3.11, avgSatMath: 505, avgSatRead: 523, acceptanceRate: 0.71 },
        size: 820,
        setting: 'Urban',
        coaches: [
            { name: 'Ted Krzywiecki', role: 'Head Coach', email: 'ted.krzywiecki@arizonachristian.edu' },
            { name: 'Jacob Broadwick', role: 'Recruiting Coordinator', email: 'jacob.broadwick@arizonachristian.edu' }
        ]
    },
    {
        id: 'NAIA-Westcliff',
        name: 'Westcliff University',
        division: 'NAIA',
        conference: 'Cal Pac',
        state: 'CA',
        city: 'Irvine',
        cost: { outOfState: 30395, currency: 'USD' },
        academics: { avgGpa: 2.50, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.73 },
        size: 1760,
        setting: 'Urban',
        coaches: [
            { name: 'Randy Dodge', role: 'Head Coach', email: 'randydodge@westcliff.edu' },
            { name: 'Tom Lancaster', role: 'Assistant Coach', email: 'tomlancaster@westcliff.edu' }
        ]
    },
    {
        id: 'NAIA-Mobile',
        name: 'University of Mobile',
        division: 'NAIA',
        conference: 'SSAC',
        state: 'AL',
        city: 'Prichard',
        cost: { outOfState: 40746, currency: 'USD' },
        academics: { avgGpa: 3.61, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.70 },
        size: 1376,
        setting: 'Suburban',
        coaches: [
            { name: 'Micheal Azira', role: 'Head Coach', email: 'mazira@umobile.edu' },
            { name: 'Unknown', role: 'Assistant Coach', email: '' }
        ]
    },
    {
        id: 'NAIA-MidAmericaNazarene',
        name: 'MidAmerica Nazarene University',
        division: 'NAIA',
        conference: 'Heart of America',
        state: 'KS',
        city: 'Olathe',
        cost: { outOfState: 49366, currency: 'USD' },
        academics: { avgGpa: 3.32, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 0.63 },
        size: 1309,
        setting: 'Suburban',
        coaches: [
            { name: 'Kevin Wardlaw', role: 'Head Coach', email: 'kpwardlaw@mnu.edu' },
            { name: 'Atanas Karagyaurov', role: 'Associate Head Coach', email: 'apkaragyaurov@mnu.edu' }
        ]
    },
    {
        id: 'NAIA-MissouriValley',
        name: 'Missouri Valley College',
        division: 'NAIA',
        conference: 'Heart of America',
        state: 'MO',
        city: 'Marshall',
        cost: { outOfState: 35220, currency: 'USD' },
        academics: { avgGpa: 2.85, avgSatMath: 480, avgSatRead: 467, acceptanceRate: 0.63 },
        size: 1787,
        setting: 'Rural',
        coaches: [
            { name: 'Vladimir Simic', role: 'Head Coach', email: 'simicv@moval.edu' },
            { name: 'Stefan Cekic', role: 'Assistant Coach', email: 'sbc1236@moval.edu' }
        ]
    },
    {
        id: 'NAIA-DaltonState',
        name: 'Dalton State College',
        division: 'NAIA',
        conference: 'SSAC',
        state: 'GA',
        city: 'Dalton',
        cost: { outOfState: 22012, currency: 'USD' },
        academics: { avgGpa: 3.10, avgSatMath: 0, avgSatRead: 0, acceptanceRate: 1.00 },
        size: 5188,
        setting: 'Suburban',
        coaches: [
            { name: 'Douglas Oliveira', role: 'Head Coach', email: 'doliveira@daltonstate.edu' },
            { name: 'David Barrueta', role: 'Assistant Coach', email: '' }
        ]
    },
    {
        id: 'NAIA-Corban',
        name: 'Corban University',
        division: 'NAIA',
        conference: 'Cascade',
        state: 'OR',
        city: 'Salem',
        cost: { outOfState: 47601, currency: 'USD' },
        academics: { avgGpa: 3.50, avgSatMath: 530, avgSatRead: 550, acceptanceRate: 0.49 },
        size: 1022,
        setting: 'Urban',
        coaches: [
            { name: 'Tim Kagey', role: 'Head Coach', email: 'tkagey@corban.edu' },
            { name: 'Justin Keegan', role: 'Assistant Coach', email: '' }
        ]
    },
    {
        id: 'NAIA-SouthernOregon',
        name: 'Southern Oregon University',
        division: 'NAIA',
        conference: 'Cascade',
        state: 'OR',
        city: 'Ashland',
        cost: { outOfState: 46315, currency: 'USD' },
        academics: { avgGpa: 3.32, avgSatMath: 535, avgSatRead: 555, acceptanceRate: 0.90 },
        size: 5607,
        setting: 'Suburban',
        coaches: [
            { name: 'Davie Carmichael', role: 'Head Coach', email: 'carmichad@sou.edu' },
            { name: 'Omar Ramirez', role: 'Assistant Coach', email: 'ramirezmo@sou.edu' }
        ]
    },
    {
        id: 'NAIA-RockyMountain',
        name: 'Rocky Mountain College',
        division: 'NAIA',
        conference: 'Frontier',
        state: 'MT',
        city: 'Billings',
        cost: { outOfState: 43752, currency: 'USD' },
        academics: { avgGpa: 3.40, avgSatMath: 507, avgSatRead: 521, acceptanceRate: 0.73 },
        size: 908,
        setting: 'Urban',
        coaches: [
            { name: 'Milo Downey', role: 'Head Coach', email: 'milo.downey@rocky.edu' },
            { name: 'Cole Catlin', role: 'Assistant Coach', email: '' }
        ]
    },
    {
        id: 'NAIA-Cumberlands',
        name: 'University of the Cumberlands',
        division: 'NAIA',
        conference: 'Mid-South',
        state: 'KY',
        city: 'Williamsburg',
        cost: { outOfState: 24884, currency: 'USD' },
        academics: { avgGpa: 3.47, avgSatMath: 520, avgSatRead: 515, acceptanceRate: 0.79 },
        size: 3041,
        setting: 'Rural',
        coaches: [
            { name: 'Paulo Neto', role: 'Head Coach', email: 'paulo.neto@ucumberlands.edu' },
            { name: 'Jack Smith', role: 'Assistant Coach', email: 'jack.smith@ucumberlands.edu' }
        ]
    }
];
